export interface PredictInput {
    sleep_hours: number;
    sleep_quality: number;
    social_media_hours: number;
    physical_activity_min: number;
    study_hours: number;
    study_target: number;
    exam_pressure: number;
    ai_usage_hours: number;
    weekly_genai_hours: number;
    mood: number;
    attended_class: boolean;
    student_type: string;
    major: string;
    year: string;
    gender: string;
    ai_dependency: number;
    primary_use_case: string;
    month: number;
}

export interface PredictResult {
    daily_pulse_score: number;
    pulse_label: string;
    is_stressed: boolean;
    stress_probability: number;
    mental_health_condition: string;
    condition_confidence: number;
    treatment_recommendation: string;
    burnout_risk: string;
    burnout_probability: number;
    predicted_exam_score: number;
    at_risk: boolean;
}

export interface Exam {
    id: string;
    subject: string;
    date: string;
    time?: string;          // HH:mm
    difficulty: "Easy" | "Medium" | "Hard";
    description?: string;
    daysAway: number;
}

export interface StudySchedule {
    mon: number;
    tue: number;
    wed: number;
    thu: number;
    fri: number;
    sat: number;
    sun: number;
}

export interface MockImportSummary {
    sleep_avg: number;
    social_media_avg: number;
    activity_avg_min: number;
    screen_time_avg: number;
}
