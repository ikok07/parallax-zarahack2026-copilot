# backend/routes/checkins.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from database import get_pool
import datetime

router = APIRouter(prefix='/users', tags=['checkins'])


class CheckinIn(BaseModel):
    date: str          # YYYY-MM-DD
    ai_usage_hours: float
    mood: int
    attended_class: bool


@router.post('/{user_id}/checkins')
async def save_checkin(user_id: str, body: CheckinIn):
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO checkins (user_id, date, ai_usage_hours, mood, attended_class)
            VALUES ($1,$2,$3,$4,$5)
            ON CONFLICT (user_id, date) DO UPDATE SET
                ai_usage_hours = EXCLUDED.ai_usage_hours,
                mood           = EXCLUDED.mood,
                attended_class = EXCLUDED.attended_class
            """,
            user_id,
            datetime.date.fromisoformat(body.date),
            body.ai_usage_hours,
            body.mood,
            body.attended_class,
        )
    return {'ok': True}


@router.get('/{user_id}/checkins')
async def list_checkins(user_id: str, days: int = 30):
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT * FROM checkins
            WHERE user_id=$1 AND date >= CURRENT_DATE - $2::int
            ORDER BY date DESC
            """,
            user_id, days,
        )
    return [dict(r) for r in rows]
