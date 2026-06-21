# backend/routes/chat.py
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import json
from datetime import datetime

from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

router = APIRouter(prefix='/chat', tags=['chat'])

# ── Tools ─────────────────────────────────────────────────────────────────────

BG_DAYS   = ['понеделник','вторник','сряда','четвъртък','петък','събота','неделя']
BG_MONTHS = ['януари','февруари','март','април','май','юни',
             'юли','август','септември','октомври','ноември','декември']


@tool
def get_current_datetime() -> str:
    """Връща текущата дата, ден от седмицата и час."""
    now = datetime.now()
    return (
        f"{BG_DAYS[now.weekday()]}, {now.day} {BG_MONTHS[now.month - 1]} {now.year} г., "
        f"{now.strftime('%H:%M')} ч."
    )


@tool
def days_until(date_str: str) -> str:
    """Изчислява колко дни остават до дадена дата (формат YYYY-MM-DD)."""
    try:
        target = datetime.strptime(date_str, '%Y-%m-%d').date()
        today  = datetime.now().date()
        diff   = (target - today).days
        if diff < 0:
            return f"Датата {date_str} е минала ({-diff} дни назад)."
        if diff == 0:
            return "Датата е ДНЕС!"
        return f"Остават {diff} дни до {date_str}."
    except ValueError:
        return "Невалиден формат на дата. Използвай YYYY-MM-DD."


_TOOLS = [get_current_datetime, days_until]

# ── LLM + agent ───────────────────────────────────────────────────────────────

_llm: ChatOpenAI | None = None


def _get_llm() -> ChatOpenAI:
    global _llm
    if _llm is None:
        _llm = ChatOpenAI(model='gpt-4o', temperature=0.7)
    return _llm


def _make_agent(system_prompt: str):
    """Create a fresh ReAct agent with the given system prompt + tools."""
    return create_react_agent(
        _get_llm(),
        tools=_TOOLS,
        prompt=system_prompt,
    )


# ── Shared helpers ────────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    user_id: str
    message: str
    history: list[ChatMessage] = []
    context: Optional[dict] = None


def _build_system_prompt(ctx: dict | None) -> str:
    now = datetime.now()
    date_str = f"{BG_DAYS[now.weekday()]}, {now.day} {BG_MONTHS[now.month-1]} {now.year} г., {now.strftime('%H:%M')} ч."

    base = (
        f"Ти си AI съветник на приложението Parallax.\n"
        f"Помагаш на студенти да разберат данните за здравето и благополучието си.\n"
        f"Пиши кратко, ясно и насърчително — като говориш с млад ученик.\n"
        f"Отговаряй само на български език. Бъди конкретен и използвай реалните числа.\n"
        f"Текуща дата и час: {date_str}\n"
    )

    if not ctx:
        return base

    pulse   = ctx.get('daily_pulse_score', '?')
    stress  = round(ctx.get('stress_probability', 0) * 100)
    mh      = ctx.get('mental_health_condition', '?')
    burnout = ctx.get('burnout_risk', '?')
    exam_sc = ctx.get('predicted_exam_score', '?')
    sleep   = ctx.get('sleep_hours', '?')
    social  = ctx.get('social_media_hours', '?')
    ai_h    = ctx.get('ai_usage_hours', '?')
    mood    = ctx.get('mood', '?')
    at_risk = ctx.get('at_risk', False)
    treat   = ctx.get('treatment_recommendation', '')

    mh_bg = {'Normal': 'Нормално', 'Anxiety': 'Тревожност',
              'Burnout': 'Прегаряне', 'Depression': 'Депресия'}.get(str(mh), str(mh))
    bo_bg = {'Low': 'Нисък', 'Medium': 'Среден', 'High': 'Висок'}.get(str(burnout), str(burnout))

    return base + f"""
Данни на потребителя за ДНЕС (от последния дневен отчет):
• Дневен резултат: {pulse}/10
• Стрес: {stress}% вероятност
• Психично здраве: {mh_bg}
• Риск от прегаряне: {bo_bg}
• Очакван резултат на изпит: {exam_sc}/100{' ⚠️ под 65!' if at_risk else ''}
• Часове сън: {sleep} ч
• Социални мрежи: {social} ч
• AI инструменти: {ai_h} ч
• Настроение: {mood}/5
{f'• Препоръка: {treat}' if treat else ''}

Ако потребителят не е въвел данни за деня, кажи му да попълни дневния отчет.
Използвай инструментите get_current_datetime и days_until когато имаш нужда от точна дата/час."""


def _build_messages(req: ChatRequest) -> list:
    msgs = []
    for msg in req.history:
        msgs.append(HumanMessage(content=msg.content) if msg.role == 'user'
                    else AIMessage(content=msg.content))
    msgs.append(HumanMessage(content=req.message))
    return msgs


# ── POST /chat — non-streaming ────────────────────────────────────────────────

@router.post('')
async def chat(req: ChatRequest):
    system  = _build_system_prompt(req.context)
    agent   = _make_agent(system)
    result  = await agent.ainvoke({'messages': _build_messages(req)})
    # Last AI message in the conversation
    reply   = next(
        (m.content for m in reversed(result['messages']) if hasattr(m, 'type') and m.type == 'ai'),
        result['messages'][-1].content
    )
    return {'reply': reply}


# ── POST /chat/stream — SSE streaming ────────────────────────────────────────

@router.post('/stream')
async def chat_stream(req: ChatRequest):
    system   = _build_system_prompt(req.context)
    agent    = _make_agent(system)
    messages = _build_messages(req)

    async def generate():
        try:
            async for event in agent.astream_events(
                {'messages': messages}, version='v2'
            ):
                if event['event'] == 'on_chat_model_stream':
                    chunk = event['data'].get('chunk')
                    if chunk and hasattr(chunk, 'content') and chunk.content:
                        # Skip tool-call content (only yield text tokens)
                        if isinstance(chunk.content, str):
                            yield f"data: {json.dumps({'token': chunk.content})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        yield 'data: [DONE]\n\n'

    return StreamingResponse(
        generate(),
        media_type='text/event-stream',
        headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'},
    )


# ── POST /chat/factor-notes ───────────────────────────────────────────────────

class FactorNotesRequest(BaseModel):
    sleep_pct:     float
    social_pct:    float
    activity_pct:  float
    study_pct:     float
    ai_pct:        float
    exam_pct:      float
    sleep_hours:   float = 0
    social_hours:  float = 0
    activity_min:  float = 0
    study_hours:   float = 0
    ai_hours:      float = 0
    exam_pressure: float = 0


@router.post('/factor-notes')
async def factor_notes(req: FactorNotesRequest):
    now = datetime.now()
    date_str = f"{now.day} {BG_MONTHS[now.month-1]} {now.year}"
    prompt = f"""Ти си AI аналитик на студентско благополучие. Дата: {date_str}.
Даваш кратки (max 12 думи), конкретни, насърчителни бележки за всеки фактор.
Пиши само на български, прост език. Използвай реалните числа.

Данни:
- Сън: {req.sleep_hours:.1f} ч/нощ ({req.sleep_pct:.0f}%)
- Социални мрежи: {req.social_hours:.1f} ч/ден ({req.social_pct:.0f}%)
- Физическа активност: {req.activity_min:.0f} мин/ден ({req.activity_pct:.0f}%)
- Учене: {req.study_hours:.1f} ч/ден ({req.study_pct:.0f}%)
- AI инструменти: {req.ai_hours:.1f} ч/ден ({req.ai_pct:.0f}%)
- Изпитен натиск: {req.exam_pressure:.1f}/10 ({req.exam_pct:.0f}%)

Върни само JSON с ключове: sleep, social_media, physical_activity, study, ai_usage, exam_pressure."""

    llm = _get_llm()
    response = await llm.ainvoke([HumanMessage(content=prompt)])
    text = response.content.strip()
    if text.startswith('```'):
        text = text.split('\n', 1)[-1].rsplit('```', 1)[0].strip()
    try:
        notes = json.loads(text)
    except json.JSONDecodeError:
        notes = {
            'sleep': 'Опитай да поспиш поне 7 часа.', 'social_media': 'Намали времето в социалните мрежи.',
            'physical_activity': 'Кратка разходка ще помогне.', 'study': 'Продължавай да учиш редовно.',
            'ai_usage': 'Балансирай AI инструментите.', 'exam_pressure': 'Подготви се стъпка по стъпка.',
        }
    return {'notes': notes}

