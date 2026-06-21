# backend/database.py
import os
import asyncpg
from dotenv import load_dotenv

load_dotenv()

_pool: asyncpg.Pool | None = None


async def get_pool() -> asyncpg.Pool:
    global _pool
    if _pool is None:
        raise RuntimeError('Database pool not initialised — call init_db() at startup')
    return _pool


async def init_db():
    global _pool
    dsn = os.getenv('DATABASE_URL')
    if not dsn:
        raise RuntimeError('DATABASE_URL env var is not set')
    _pool = await asyncpg.create_pool(dsn, min_size=1, max_size=5, ssl='require')
    await _create_tables(_pool)


async def close_db():
    global _pool
    if _pool:
        await _pool.close()
        _pool = None


_CREATE_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id              TEXT PRIMARY KEY,
    name            TEXT,
    student_type    TEXT,
    major           TEXT,
    year            TEXT,
    gender          TEXT,
    ai_dependency   INTEGER,
    primary_use_case TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS health_summaries (
    id               SERIAL PRIMARY KEY,
    user_id          TEXT REFERENCES users(id) ON DELETE CASCADE,
    sleep_avg        FLOAT,
    social_media_avg FLOAT,
    activity_avg_min FLOAT,
    screen_time_avg  FLOAT,
    imported_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exams (
    id         TEXT PRIMARY KEY,
    user_id    TEXT REFERENCES users(id) ON DELETE CASCADE,
    subject    TEXT,
    date       DATE,
    difficulty TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS checkins (
    id              SERIAL PRIMARY KEY,
    user_id         TEXT REFERENCES users(id) ON DELETE CASCADE,
    date            DATE NOT NULL,
    ai_usage_hours  FLOAT,
    mood            INTEGER,
    attended_class  BOOLEAN,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, date)
);

CREATE TABLE IF NOT EXISTS predictions (
    id                       SERIAL PRIMARY KEY,
    user_id                  TEXT REFERENCES users(id) ON DELETE CASCADE,
    date                     DATE NOT NULL,
    daily_pulse_score        FLOAT,
    pulse_label              TEXT,
    is_stressed              BOOLEAN,
    stress_probability       FLOAT,
    mental_health_condition  TEXT,
    condition_confidence     FLOAT,
    treatment_recommendation TEXT,
    burnout_risk             TEXT,
    burnout_probability      FLOAT,
    predicted_exam_score     FLOAT,
    at_risk                  BOOLEAN,
    created_at               TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, date)
);
"""


async def _create_tables(pool: asyncpg.Pool):
    async with pool.acquire() as conn:
        await conn.execute(_CREATE_SQL)
