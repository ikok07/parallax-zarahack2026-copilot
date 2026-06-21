# backend/routes/users.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from database import get_pool

router = APIRouter(prefix='/users', tags=['users'])


class UserUpsert(BaseModel):
    id: str
    name: Optional[str] = None
    student_type: Optional[str] = None
    major: Optional[str] = None
    year: Optional[str] = None
    gender: Optional[str] = None
    ai_dependency: Optional[int] = None
    primary_use_case: Optional[str] = None


class HealthSummaryIn(BaseModel):
    sleep_avg: float
    social_media_avg: float
    activity_avg_min: float
    screen_time_avg: float


@router.post('')
async def upsert_user(body: UserUpsert):
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO users (id, name, student_type, major, year, gender, ai_dependency, primary_use_case)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            ON CONFLICT (id) DO UPDATE SET
                name             = EXCLUDED.name,
                student_type     = EXCLUDED.student_type,
                major            = EXCLUDED.major,
                year             = EXCLUDED.year,
                gender           = EXCLUDED.gender,
                ai_dependency    = EXCLUDED.ai_dependency,
                primary_use_case = EXCLUDED.primary_use_case
            """,
            body.id, body.name, body.student_type, body.major,
            body.year, body.gender, body.ai_dependency, body.primary_use_case,
        )
    return {'ok': True}


@router.get('/{user_id}')
async def get_user(user_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow('SELECT * FROM users WHERE id=$1', user_id)
    if not row:
        raise HTTPException(404, 'User not found')
    return dict(row)


@router.post('/{user_id}/health')
async def save_health(user_id: str, body: HealthSummaryIn):
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO health_summaries (user_id, sleep_avg, social_media_avg, activity_avg_min, screen_time_avg)
            VALUES ($1,$2,$3,$4,$5)
            """,
            user_id, body.sleep_avg, body.social_media_avg, body.activity_avg_min, body.screen_time_avg,
        )
    return {'ok': True}


@router.get('/{user_id}/health/latest')
async def get_latest_health(user_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            'SELECT * FROM health_summaries WHERE user_id=$1 ORDER BY imported_at DESC LIMIT 1',
            user_id,
        )
    if not row:
        raise HTTPException(404, 'No health data found')
    return dict(row)
