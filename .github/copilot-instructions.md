# Parallax — Copilot Instructions

## Project overview

**Parallax** — a student wellbeing web app. Students do a 30-second daily check-in (AI usage, mood, class attendance). The app combines that with imported health data (sleep, social media, activity) and exam schedule, runs 4 pre-trained ML models on a Python backend, and returns a **Daily Pulse Score (1–10)** with predictions.

## Repository structure

```
zarahack2026/
├── frontend/          ← Next.js 14 (App Router, TypeScript)
├── backend/           ← FastAPI (Python)
│   ├── main.py
│   ├── predict.py     ← inference logic
│   ├── mock_health.py ← fake health data generator
│   └── models/        ← .pkl files (do not modify)
├── models/            ← original .pkl source files
├── data/              ← raw CSVs (training data only)
└── notebooks/         ← training scripts (do not modify)
```

## Backend — FastAPI + scikit-learn

### Critical: all predictions come from Python

**Never compute predictions in JavaScript/TypeScript.** Every prediction (stress, mental health, burnout, exam score, pulse score) is returned by `POST /predict`. The frontend only displays results.

### `POST /predict` — request shape

```ts
{
    sleep_hours: number; // from mock health import
    sleep_quality: number; // from mock health import
    social_media_hours: number; // from mock health import
    physical_activity_min: number;
    study_hours: number;
    study_target: number;
    exam_pressure: number; // computed from exam schedule (0–10)
    ai_usage_hours: number; // from daily check-in
    weekly_genai_hours: number; // rolling 7-day sum of ai_usage_hours
    mood: number; // 1–5 from check-in
    attended_class: boolean;
    student_type: string; // see exact values below
    major: string; // see exact values below
    year: string; // see exact values below
    gender: string;
    ai_dependency: number; // 1–10, set in onboarding
    primary_use_case: string; // see exact values below
    month: number; // 1–12
}
```

### `POST /predict` — response shape

```ts
{
    daily_pulse_score: number; // 1–10
    pulse_label: string; // 'Excellent day' | 'Good day' | 'Okay day' | 'Rough day' | 'Hard day'
    is_stressed: boolean;
    stress_probability: number; // 0–1
    mental_health_condition: string; // 'Normal' | 'Anxiety' | 'Burnout' | 'Depression'
    condition_confidence: number; // 0–1
    treatment_recommendation: string;
    burnout_risk: string; // 'Low' | 'Medium' | 'High'
    burnout_probability: number; // 0–1
    predicted_exam_score: number; // 55–101
    at_risk: boolean;
}
```

### Exact label encoder values — use these strings exactly

Wrong values will throw in the Python encoder. The backend has try/except fallbacks but always pass correct values from the frontend.

| Field              | Allowed values                                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `student_type`     | `college` · `school` · `working_student`                                                                               |
| `major`            | `Arts` · `Business` · `Humanities` · `Medical` · `STEM`                                                                |
| `year`             | `Freshman` · `Sophomore` · `Junior` · `Senior` · `Graduate`                                                            |
| `gender`           | `Male` · `Female`                                                                                                      |
| `primary_use_case` | `Debugging/Troubleshooting` · `Direct_Answer_Generation` · `Summarizing_Reading` · `Ideation` · `Copywriting/Drafting` |

### Model pipeline order (stress output feeds mental health)

1. Stress classifier → `is_stressed` (0/1), `stress_probability`
2. Mental health classifier — takes `stress_level` = output of step 1
3. Burnout classifier — independent
4. Exam score regressor — independent

### Model files

Each `.pkl` is a dict: `{'model': ..., 'imputer': ..., 'le_*': ..., 'features': [...]}`. Load once at startup via `joblib.load()`. Never reload per request.

## Frontend — Next.js 14 (App Router)

### TypeScript types

Always use `PredictResult` (from `lib/types.ts`) for API responses. Never use `any` for prediction data.

### Caching predictions

Cache `POST /predict` results in `localStorage` as `predict_cache_YYYY-MM-DD`. On dashboard load, check cache first before calling the API. Cache is invalidated after a check-in submission.

### Demo user — Alex Chen

- `localStorage.user_id = 'demo-alex-chen'` on first visit
- Uses `ALEX_INPUTS` from `lib/mockData.ts` as the predict payload
- The demo banner is shown whenever `user_id === 'demo-alex-chen'`
- "Try Onboarding Flow" clears all `localStorage` keys and redirects to `/onboarding/profile`

### Exam pressure formula

Computed client-side from exam schedule before calling `/predict`:

```ts
function computeExamPressure(exams: Exam[]): number {
    const today = new Date();
    const difficultyWeight = { Easy: 1, Medium: 2, Hard: 3 };
    let pressure = 0;
    for (const exam of exams) {
        const daysAway = Math.ceil(
            (new Date(exam.date).getTime() - today.getTime()) / 86400000,
        );
        if (daysAway >= 0 && daysAway <= 14) {
            const urgency = (14 - daysAway) / 14;
            pressure += difficultyWeight[exam.difficulty] * urgency;
        }
    }
    return Math.min(10, +(pressure * 2).toFixed(1));
}
```

### Pages

| Route                  | Description                                                          |
| ---------------------- | -------------------------------------------------------------------- |
| `/`                    | Redirect → `/dashboard`                                              |
| `/dashboard`           | Main screen — loads predictions from backend                         |
| `/checkin`             | 3-question daily check-in → calls `/predict` → caches → `/dashboard` |
| `/chat`                | AI companion chat (canned responses keyed on keyword match)          |
| `/history`             | 7/14/30-day trend charts (client-side generated demo data)           |
| `/schedule`            | Exam CRUD + study targets (stored in `localStorage`)                 |
| `/onboarding/profile`  | Step 1: name, type, major, year, gender, AI habits                   |
| `/onboarding/import`   | Step 2: calls `POST /mock-import` → shows health summary             |
| `/onboarding/schedule` | Step 3: add exams → calls `POST /predict` → `/dashboard`             |

### Navigation

- Sidebar (desktop) / bottom nav (mobile) on all non-onboarding pages
- Demo banner (amber strip) on all non-onboarding pages
- Active nav item: `text-[#7A6CDB] bg-[#F6F4FB] font-semibold`
- "Check In" nav item shows `"Today!"` badge if `localStorage.checkin_today !== today`

## Color palette

| Token           | Hex       | Use                                |
| --------------- | --------- | ---------------------------------- |
| Page background | `#F6F4FB` | `<body>`, page wrappers            |
| Card background | `#FFFFFF` | Cards, sidebar, modals             |
| Accent          | `#7A6CDB` | Buttons, active links, chart lines |
| Strong CTA      | `#6C5DD3` | Primary buttons                    |
| Soft accent     | `#9D8DF1` | Badge fills, hover, chart area     |
| Main text       | `#2A2540` | Headings, body                     |
| Muted text      | `#6E6688` | Labels, captions                   |
| Border          | `#E6E1F2` | Card borders, dividers, inputs     |
| Bad/stress      | `#EF4444` | Stress, negative indicators        |
| Good            | `#10B981` | Positive scores, success           |
| Warning         | `#F59E0B` | Medium risk, caution               |

**Light theme only — no dark mode.**

Tailwind custom colors are registered under `brand.*` in `tailwind.config.ts`.

## Chart colors (Recharts)

- Pulse score → `#7A6CDB`
- Stress probability → `#EF4444`
- Sleep hours → `#38BDF8`
- Social media → `#F59E0B`
- AI usage → `#9D8DF1`

## Conventions

- `'use client'` on any component that uses `useState`, `useEffect`, or browser APIs
- Keep API calls in `lib/api.ts` — never inline `fetch` in components
- Store user state in `localStorage` only (no auth, no sessions, no cookies)
- Use `shadcn/ui` components for forms, badges, cards, and separators
- Use `Recharts` for all charts — always wrap in `ResponsiveContainer`
- Animate dashboard cards with Framer Motion `variants` staggered by 0.1s

## Running locally

```bash
# Backend (port 8000)
cd backend && uvicorn main:app --reload --port 8000

# Frontend (port 3000)
cd frontend && npm run dev
```

CORS is configured to allow `http://localhost:3000`. Set `NEXT_PUBLIC_API_URL=http://localhost:8000` in `frontend/.env.local`.
