# backend/routes/exams.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from database import get_pool
import datetime

router = APIRouter(prefix='/users', tags=['exams'])


class ExamIn(BaseModel):
    id: str
    subject: str
    date: str          # YYYY-MM-DD
    difficulty: str    # Easy | Medium | Hard


@router.post('/{user_id}/exams')
async def upsert_exam(user_id: str, body: ExamIn):
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO exams (id, user_id, subject, date, difficulty)
            VALUES ($1,$2,$3,$4,$5)
            ON CONFLICT (id) DO UPDATE SET
                subject    = EXCLUDED.subject,
                date       = EXCLUDED.date,
                difficulty = EXCLUDED.difficulty
            """,
            body.id, user_id, body.subject,
            datetime.date.fromisoformat(body.date),
            body.difficulty,
        )
    return {'ok': True}


@router.get('/{user_id}/exams')
async def list_exams(user_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            'SELECT * FROM exams WHERE user_id=$1 ORDER BY date ASC',
            user_id,
        )
    today = datetime.date.today()
    result = []
    for r in rows:
        d = dict(r)
        days_away = (d['date'] - today).days
        d['date'] = d['date'].isoformat()
        d['daysAway'] = days_away
        result.append(d)
    return result


@router.delete('/{user_id}/exams/{exam_id}')
async def delete_exam(user_id: str, exam_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        result = await conn.execute(
            'DELETE FROM exams WHERE id=$1 AND user_id=$2', exam_id, user_id,
        )
    if result == 'DELETE 0':
        raise HTTPException(404, 'Exam not found')
    return {'ok': True}
