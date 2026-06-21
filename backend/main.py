# backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from predict import load_models, run_predict
from mock_health import generate_health_history, health_summary
from database import init_db, close_db
from routes.users import router as users_router
from routes.checkins import router as checkins_router
from routes.exams import router as exams_router
from routes.predictions import router as predictions_router
from routes.chat import router as chat_router

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_models()
    await init_db()
    yield
    await close_db()


app = FastAPI(title='Parallax API', lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=False,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(users_router)
app.include_router(checkins_router)
app.include_router(exams_router)
app.include_router(predictions_router)
app.include_router(chat_router)


# ── /predict ─────────────────────────────────────────────────────────────────

class PredictInput(BaseModel):
    sleep_hours: float
    sleep_quality: float = 6.0
    social_media_hours: float
    physical_activity_min: float
    study_hours: float
    study_target: float = 3.0
    exam_pressure: float
    ai_usage_hours: float
    weekly_genai_hours: float
    mood: int                        # 1–5
    attended_class: bool = True
    student_type: str = 'college'    # college | school | working_student
    major: str = 'STEM'              # Arts | Business | Humanities | Medical | STEM
    year: str = 'Junior'             # Freshman | Sophomore | Junior | Senior | Graduate
    gender: str = 'Male'             # Male | Female
    ai_dependency: int = 5           # 1–10
    primary_use_case: str = 'Debugging/Troubleshooting'
    month: int


@app.post('/predict')
def predict(inp: PredictInput):
    return run_predict(inp.model_dump())


# ── /mock-import ─────────────────────────────────────────────────────────────

class MockImportRequest(BaseModel):
    user_id: str
    days: int = 30


@app.post('/mock-import')
def mock_import(req: MockImportRequest):
    history = generate_health_history(req.user_id, req.days)
    summary = health_summary(history)
    return {'history': history, 'summary': summary}


# ── /health ──────────────────────────────────────────────────────────────────

@app.get('/health')
def health():
    return {'status': 'ok'}
