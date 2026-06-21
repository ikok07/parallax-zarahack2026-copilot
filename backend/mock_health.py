# backend/mock_health.py
import random, hashlib
from datetime import date, timedelta


def generate_health_history(seed_str: str, days: int = 30) -> list[dict]:
    """Deterministic per user — same seed always gives same history."""
    seed = int(hashlib.md5(seed_str.encode()).hexdigest(), 16) % (2**32)
    rng = random.Random(seed)
    result = []
    today = date.today()
    for i in range(days - 1, -1, -1):
        d = today - timedelta(days=i)
        result.append({
            'date':                  d.isoformat(),
            'sleep_hours':           round(rng.gauss(6.5, 1.0), 1),
            'sleep_quality':         round(rng.uniform(4.0, 8.5), 1),
            'social_media_hours':    round(rng.gauss(3.5, 1.2), 1),
            'physical_activity_min': int(rng.gauss(30, 20)),
            'screen_time_total_h':   round(rng.gauss(7.0, 1.5), 1),
        })
    for r in result:
        r['sleep_hours']           = max(3.0, min(10.0, r['sleep_hours']))
        r['sleep_quality']         = max(2.0, min(10.0, r['sleep_quality']))
        r['social_media_hours']    = max(0.5, min(8.0,  r['social_media_hours']))
        r['physical_activity_min'] = max(0,   min(120,  r['physical_activity_min']))
        r['screen_time_total_h']   = max(2.0, min(14.0, r['screen_time_total_h']))
    return result


def health_summary(history: list[dict]) -> dict:
    n = len(history)
    return {
        'sleep_avg':        round(sum(r['sleep_hours'] for r in history) / n, 1),
        'social_media_avg': round(sum(r['social_media_hours'] for r in history) / n, 1),
        'activity_avg_min': round(sum(r['physical_activity_min'] for r in history) / n),
        'screen_time_avg':  round(sum(r['screen_time_total_h'] for r in history) / n, 1),
    }
