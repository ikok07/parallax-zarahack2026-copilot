# backend/predict.py
import joblib, numpy as np, os

MODELS_DIR = os.path.join(os.path.dirname(__file__), 'models')
_bundles: dict = {}


def load_models():
    _bundles['stress']  = joblib.load(f'{MODELS_DIR}/stress_classifier.pkl')
    _bundles['mh']      = joblib.load(f'{MODELS_DIR}/mental_health_classifier.pkl')
    _bundles['burnout'] = joblib.load(f'{MODELS_DIR}/burnout_classifier.pkl')
    _bundles['exam']    = joblib.load(f'{MODELS_DIR}/exam_score_regressor.pkl')


TREATMENT_MAP = {
    'Normal':     'No treatment needed — maintain healthy habits and regular exercise.',
    'Anxiety':    'CBT, mindfulness, reduce caffeine, improve sleep hygiene.',
    'Burnout':    'Rest, work-life balance, reduce workload, therapy, meditation.',
    'Depression': 'Psychotherapy, regular exercise, social engagement, consult a doctor.',
}


def run_predict(inp: dict) -> dict:
    s  = _bundles['stress']
    mh = _bundles['mh']
    bo = _bundles['burnout']
    ex = _bundles['exam']

    # ── Model 1: Stress ──────────────────────────────────────────────────────
    try:
        st_enc = s['le_student_type'].transform([inp['student_type']])[0]
    except Exception:
        st_enc = s['le_student_type'].transform(['unknown'])[0]

    X_s = s['imputer'].transform([[
        inp['sleep_hours'],
        inp['study_hours'],
        inp['social_media_hours'],
        inp['exam_pressure'],
        st_enc,
        inp['month'],
    ]])
    stress_prob = float(s['model'].predict_proba(X_s)[0][1])
    is_stressed = int(stress_prob >= 0.5)

    # ── Model 2: Mental Health ───────────────────────────────────────────────
    physical_activity_days = min(inp['physical_activity_min'] / 60.0, 7.0)
    mood_score = inp['mood'] * 2.0  # map 1–5 → 2–10

    X_mh = [[
        inp['sleep_hours'],
        inp.get('sleep_quality', 6.0),
        inp['social_media_hours'],
        inp['exam_pressure'],
        physical_activity_days,
        is_stressed,
        mood_score,
    ]]
    mh_idx   = mh['model'].predict(X_mh)[0]
    mh_proba = mh['model'].predict_proba(X_mh)[0]
    condition  = mh['label_encoder'].inverse_transform([mh_idx])[0]
    confidence = float(mh_proba.max())
    treatment  = TREATMENT_MAP.get(condition, '')

    # ── Model 3: Burnout ─────────────────────────────────────────────────────
    try:
        major_enc = bo['le_major'].transform([inp['major']])[0]
    except Exception:
        major_enc = bo['le_major'].transform(['STEM'])[0]
    try:
        year_enc = bo['le_year'].transform([inp['year']])[0]
    except Exception:
        year_enc = bo['le_year'].transform(['Junior'])[0]
    try:
        uc_enc = bo['le_use_case'].transform([inp['primary_use_case']])[0]
    except Exception:
        uc_enc = bo['le_use_case'].transform(['Debugging/Troubleshooting'])[0]

    X_bo = [[
        inp['weekly_genai_hours'],
        inp['study_hours'],
        major_enc,
        year_enc,
        inp['exam_pressure'],
        inp['ai_dependency'],
        uc_enc,
    ]]
    bo_idx   = bo['model'].predict(X_bo)[0]
    bo_proba = bo['model'].predict_proba(X_bo)[0]
    burnout_risk = bo['le_burnout'].inverse_transform([bo_idx])[0]
    burnout_prob = float(bo_proba.max())

    # ── Model 4: Exam Score ──────────────────────────────────────────────────
    attendance = 85.0 if inp.get('attended_class', True) else 60.0
    try:
        gender_enc = ex['le_gender'].transform([inp.get('gender', 'Male')])[0]
    except Exception:
        gender_enc = ex['le_gender'].transform(['Male'])[0]
    phys_days = min(inp['physical_activity_min'] / 60.0, 7.0)

    X_ex = ex['imputer'].transform([[
        inp['study_hours'],
        attendance,
        inp['sleep_hours'],
        phys_days,
        gender_enc,
    ]])
    exam_score = float(ex['model'].predict(X_ex)[0])

    # ── Daily Pulse Score ────────────────────────────────────────────────────
    pulse = _pulse(inp)

    return {
        'daily_pulse_score':        round(pulse, 1),
        'pulse_label':              _pulse_label(pulse),
        'is_stressed':              bool(is_stressed),
        'stress_probability':       round(stress_prob, 3),
        'mental_health_condition':  condition,
        'condition_confidence':     round(confidence, 3),
        'treatment_recommendation': treatment,
        'burnout_risk':             burnout_risk,
        'burnout_probability':      round(burnout_prob, 3),
        'predicted_exam_score':     round(exam_score, 1),
        'at_risk':                  exam_score < 65,
    }


def _pulse(p: dict) -> float:
    sh = p['sleep_hours']
    score  = 2.5 if 7 <= sh <= 9 else 1.8 if 6 <= sh < 7 else 1.0 if 5 <= sh < 6 else 0.3
    score += (p['mood'] / 5.0) * 2.0
    score += 1.0 if p['physical_activity_min'] >= 30 else 0.5 if p['physical_activity_min'] >= 15 else 0.0
    score += max(0.0, 1.5 - max(0.0, p['social_media_hours'] - 2) * 0.5)
    score += max(0.0, 1.5 - max(0.0, p['ai_usage_hours'] - 3) * 0.25)
    target = p.get('study_target') or 3
    score += min(p['study_hours'] / target, 1.0) * 1.5
    return min(10.0, score)


def _pulse_label(s: float) -> str:
    if s >= 8.5: return 'Excellent day'
    if s >= 7.0: return 'Good day'
    if s >= 5.0: return 'Okay day'
    if s >= 3.0: return 'Rough day'
    return 'Hard day'
