import { PredictInput, Exam } from "./types";

export const ALEX_INPUTS: PredictInput = {
    sleep_hours: 5.5,
    sleep_quality: 5.2,
    social_media_hours: 4.2,
    physical_activity_min: 22,
    study_hours: 2.5,
    study_target: 3.0,
    exam_pressure: 8.2,
    ai_usage_hours: 3.5,
    weekly_genai_hours: 18.0,
    mood: 3,
    attended_class: true,
    student_type: "college",
    major: "STEM",
    year: "Junior",
    gender: "Male",
    ai_dependency: 7,
    primary_use_case: "Debugging/Troubleshooting",
    month: new Date().getMonth() + 1,
};

export const DEMO_USER = {
    id: "demo-alex-chen",
    name: "Иван Иванов",
    studentType: "college",
    major: "Computer Science",
    year: "Junior",
    aiDependency: 7,
    primaryUseCase: "Debugging/Troubleshooting",
    gender: "Male",
};

export const DEMO_EXAMS: Exam[] = [
    { id: "e1", subject: "Статистика",    date: "2026-06-24", time: "09:00", difficulty: "Hard",   daysAway: 3,  description: "Конспект: гл. 1–8, задачи от упражненията" },
    { id: "e2", subject: "Алгоритми",     date: "2026-06-29", time: "10:30", difficulty: "Medium", daysAway: 8  },
    { id: "e3", subject: "Бази от данни", date: "2026-07-06", time: "09:00", difficulty: "Easy",   daysAway: 15 },
];

export const DEMO_WEEK = {
    labels: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
    scores: [6.2, 5.8, 7.1, 6.4, 6.9, 6.5, 6.8],
};

export const DEMO_AGENT_SUMMARY =
    "Тази седмица си спал средно 6.1 часа — малко под препоръчаните 7 часа. В петък социалните мрежи са достигнали до 4.2 часа — точно тогава настроението ти е паднало. Изпитът по Статистика е след 3 дни! Тази вечер остави телефона от 21:00 и учи 90 минути утре сутринта.";

export const DEMO_TOP_REC =
    "💤 Поспи поне 7.5 часа тази вечер — това е най-важното нещо, което можеш да направиш сега!";

export function generateHistory(days = 30) {
    const result = [];
    const today = new Date();
    const rng = (min: number, max: number) => min + Math.random() * (max - min);
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        result.push({
            date: d.toLocaleDateString("bg-BG", { day: "2-digit", month: "short" }),
            pulseScore:          +rng(5.2, 8.5).toFixed(1),
            sleepHours:          +rng(4.8, 8.5).toFixed(1),
            socialMediaHours:    +rng(1.2, 5.5).toFixed(1),
            stressProbability:   +rng(0.25, 0.8).toFixed(2),
            aiUsageHours:        +rng(0.5, 5.0).toFixed(1),
        });
    }
    return result;
}

// ── Pre-seeded 30-day history (realistic exam-period trend) ──────────────────
function daysAgo(n: number): string {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toLocaleDateString('bg-BG', { day: '2-digit', month: 'short' });
}

export const DEMO_HISTORY_30 = [
    // Week 1 (30-23 days ago) — relaxed, good habits
    { date: daysAgo(29), pulseScore: 7.8, sleepHours: 7.5, socialMediaHours: 2.1, stressProbability: 0.22, aiUsageHours: 1.2 },
    { date: daysAgo(28), pulseScore: 7.4, sleepHours: 7.2, socialMediaHours: 2.4, stressProbability: 0.25, aiUsageHours: 1.5 },
    { date: daysAgo(27), pulseScore: 8.1, sleepHours: 8.0, socialMediaHours: 1.8, stressProbability: 0.18, aiUsageHours: 1.0 },
    { date: daysAgo(26), pulseScore: 7.6, sleepHours: 7.0, socialMediaHours: 2.6, stressProbability: 0.28, aiUsageHours: 1.8 },
    { date: daysAgo(25), pulseScore: 7.9, sleepHours: 7.8, socialMediaHours: 2.0, stressProbability: 0.20, aiUsageHours: 1.3 },
    { date: daysAgo(24), pulseScore: 7.2, sleepHours: 6.8, socialMediaHours: 3.0, stressProbability: 0.32, aiUsageHours: 2.1 },
    { date: daysAgo(23), pulseScore: 6.9, sleepHours: 6.5, socialMediaHours: 3.2, stressProbability: 0.35, aiUsageHours: 2.4 },
    // Week 2 (22-16 days ago) — slight decline, more AI usage
    { date: daysAgo(22), pulseScore: 7.1, sleepHours: 7.0, socialMediaHours: 2.8, stressProbability: 0.30, aiUsageHours: 2.2 },
    { date: daysAgo(21), pulseScore: 6.8, sleepHours: 6.5, socialMediaHours: 3.5, stressProbability: 0.38, aiUsageHours: 2.8 },
    { date: daysAgo(20), pulseScore: 7.3, sleepHours: 7.2, socialMediaHours: 2.5, stressProbability: 0.27, aiUsageHours: 2.0 },
    { date: daysAgo(19), pulseScore: 6.6, sleepHours: 6.2, socialMediaHours: 3.8, stressProbability: 0.42, aiUsageHours: 3.0 },
    { date: daysAgo(18), pulseScore: 6.4, sleepHours: 6.0, socialMediaHours: 4.0, stressProbability: 0.45, aiUsageHours: 3.2 },
    { date: daysAgo(17), pulseScore: 7.0, sleepHours: 7.1, socialMediaHours: 2.9, stressProbability: 0.33, aiUsageHours: 2.5 },
    { date: daysAgo(16), pulseScore: 6.7, sleepHours: 6.4, socialMediaHours: 3.6, stressProbability: 0.40, aiUsageHours: 3.1 },
    // Week 3 (15-9 days ago) — exam pressure building
    { date: daysAgo(15), pulseScore: 6.3, sleepHours: 6.0, socialMediaHours: 4.2, stressProbability: 0.48, aiUsageHours: 3.4 },
    { date: daysAgo(14), pulseScore: 6.1, sleepHours: 5.8, socialMediaHours: 4.5, stressProbability: 0.52, aiUsageHours: 3.6 },
    { date: daysAgo(13), pulseScore: 5.8, sleepHours: 5.5, socialMediaHours: 4.8, stressProbability: 0.58, aiUsageHours: 3.8 },
    { date: daysAgo(12), pulseScore: 6.5, sleepHours: 6.8, socialMediaHours: 3.2, stressProbability: 0.44, aiUsageHours: 3.0 },
    { date: daysAgo(11), pulseScore: 6.0, sleepHours: 5.7, socialMediaHours: 4.6, stressProbability: 0.55, aiUsageHours: 3.7 },
    { date: daysAgo(10), pulseScore: 5.6, sleepHours: 5.4, socialMediaHours: 4.9, stressProbability: 0.61, aiUsageHours: 4.0 },
    { date: daysAgo(9),  pulseScore: 5.4, sleepHours: 5.2, socialMediaHours: 5.1, stressProbability: 0.65, aiUsageHours: 4.2 },
    // Week 4 (8-0 days ago) — high stress, exam week
    { date: daysAgo(8),  pulseScore: 5.7, sleepHours: 5.6, socialMediaHours: 4.3, stressProbability: 0.60, aiUsageHours: 3.9 },
    { date: daysAgo(7),  pulseScore: 5.2, sleepHours: 5.0, socialMediaHours: 5.2, stressProbability: 0.68, aiUsageHours: 4.5 },
    { date: daysAgo(6),  pulseScore: 4.9, sleepHours: 4.8, socialMediaHours: 5.5, stressProbability: 0.72, aiUsageHours: 4.8 },
    { date: daysAgo(5),  pulseScore: 5.1, sleepHours: 5.1, socialMediaHours: 4.8, stressProbability: 0.67, aiUsageHours: 4.3 },
    { date: daysAgo(4),  pulseScore: 5.5, sleepHours: 5.4, socialMediaHours: 4.4, stressProbability: 0.62, aiUsageHours: 3.8 },
    { date: daysAgo(3),  pulseScore: 5.3, sleepHours: 5.3, socialMediaHours: 4.6, stressProbability: 0.64, aiUsageHours: 4.0 },
    { date: daysAgo(2),  pulseScore: 5.9, sleepHours: 5.7, socialMediaHours: 4.1, stressProbability: 0.57, aiUsageHours: 3.7 },
    { date: daysAgo(1),  pulseScore: 6.2, sleepHours: 5.9, socialMediaHours: 4.0, stressProbability: 0.54, aiUsageHours: 3.5 },
    { date: daysAgo(0),  pulseScore: 5.7, sleepHours: 5.5, socialMediaHours: 4.2, stressProbability: 0.53, aiUsageHours: 3.5 },
];
