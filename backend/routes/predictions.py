# backend/routes/predictions.py
from fastapi import APIRouter
from pydantic import BaseModel
from database import get_pool
import datetime

router = APIRouter(prefix='/users', tags=['predictions'])


class PredictionIn(BaseModel):
    date: str
    daily_pulse_score: float
    pulse_label: str
    is_stressed: bool
    stress_probability: float
    mental_health_condition: str
    condition_confidence: float
    treatment_recommendation: str
    burnout_risk: str
    burnout_probability: float
    predicted_exam_score: float
    at_risk: bool


@router.post('/{user_id}/predictions')
async def save_prediction(user_id: str, body: PredictionIn):
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO predictions (
                user_id, date, daily_pulse_score, pulse_label, is_stressed,
                stress_probability, mental_health_condition, condition_confidence,
                treatment_recommendation, burnout_risk, burnout_probability,
                predicted_exam_score, at_risk
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
            ON CONFLICT (user_id, date) DO UPDATE SET
                daily_pulse_score       = EXCLUDED.daily_pulse_score,
                pulse_label             = EXCLUDED.pulse_label,
                is_stressed             = EXCLUDED.is_stressed,
                stress_probability      = EXCLUDED.stress_probability,
                mental_health_condition = EXCLUDED.mental_health_condition,
                condition_confidence    = EXCLUDED.condition_confidence,
                treatment_recommendation= EXCLUDED.treatment_recommendation,
                burnout_risk            = EXCLUDED.burnout_risk,
                burnout_probability     = EXCLUDED.burnout_probability,
                predicted_exam_score    = EXCLUDED.predicted_exam_score,
                at_risk                 = EXCLUDED.at_risk
            """,
            user_id,
            datetime.date.fromisoformat(body.date),
            body.daily_pulse_score, body.pulse_label, body.is_stressed,
            body.stress_probability, body.mental_health_condition,
            body.condition_confidence, body.treatment_recommendation,
            body.burnout_risk, body.burnout_probability,
            body.predicted_exam_score, body.at_risk,
        )
    return {'ok': True}


@router.get('/{user_id}/predictions')
async def list_predictions(user_id: str, days: int = 30):
    pool = await get_pool()
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT * FROM predictions
            WHERE user_id=$1 AND date >= CURRENT_DATE - $2::int
            ORDER BY date DESC
            """,
            user_id, days,
        )
    return [
        {**dict(r), 'date': r['date'].isoformat(), 'created_at': r['created_at'].isoformat()}
        for r in rows
    ]
