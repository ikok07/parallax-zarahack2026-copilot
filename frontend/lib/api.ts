import { PredictInput, PredictResult, MockImportSummary, Exam } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── ML inference ─────────────────────────────────────────────────────────────

export async function predict(input: PredictInput): Promise<PredictResult> {
    const res = await fetch(`${BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("Predict failed");
    return res.json();
}

export async function mockImport(
    userId: string,
): Promise<{ summary: MockImportSummary }> {
    const res = await fetch(`${BASE}/mock-import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, days: 30 }),
    });
    if (!res.ok) throw new Error("Mock import failed");
    return res.json();
}

// ── Users ─────────────────────────────────────────────────────────────────────

export interface UserProfile {
    id: string;
    name?: string;
    student_type?: string;
    major?: string;
    year?: string;
    gender?: string;
    ai_dependency?: number;
    primary_use_case?: string;
}

export async function upsertUser(profile: UserProfile): Promise<void> {
    const res = await fetch(`${BASE}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
    });
    if (!res.ok) throw new Error("Upsert user failed");
}

export async function saveHealthSummary(
    userId: string,
    summary: MockImportSummary,
): Promise<void> {
    const res = await fetch(`${BASE}/users/${userId}/health`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(summary),
    });
    if (!res.ok) throw new Error("Save health failed");
}

// ── Exams ─────────────────────────────────────────────────────────────────────

export async function upsertExam(userId: string, exam: Exam): Promise<void> {
    const res = await fetch(`${BASE}/users/${userId}/exams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exam),
    });
    if (!res.ok) throw new Error("Upsert exam failed");
}

export async function deleteExam(userId: string, examId: string): Promise<void> {
    const res = await fetch(`${BASE}/users/${userId}/exams/${examId}`, {
        method: "DELETE",
    });
    if (!res.ok) throw new Error("Delete exam failed");
}

export async function listExams(userId: string): Promise<Exam[]> {
    const res = await fetch(`${BASE}/users/${userId}/exams`);
    if (!res.ok) throw new Error("List exams failed");
    return res.json();
}

// ── Check-ins ─────────────────────────────────────────────────────────────────

export async function saveCheckin(
    userId: string,
    checkin: { date: string; ai_usage_hours: number; mood: number; attended_class: boolean },
): Promise<void> {
    const res = await fetch(`${BASE}/users/${userId}/checkins`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checkin),
    });
    if (!res.ok) throw new Error("Save checkin failed");
}

// ── AI Chat ───────────────────────────────────────────────────────────────────

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

export async function chat(
    userId: string,
    message: string,
    history: ChatMessage[],
    context?: Partial<PredictResult> & Partial<PredictInput>,
): Promise<string> {
    const res = await fetch(`${BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, message, history, context }),
    });
    if (!res.ok) throw new Error('Chat failed');
    const data = await res.json();
    return data.reply as string;
}

export async function* chatStream(
    userId: string,
    message: string,
    history: ChatMessage[],
    context?: Partial<PredictResult> & Partial<PredictInput>,
): AsyncGenerator<string> {
    const res = await fetch(`${BASE}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, message, history, context }),
    });
    if (!res.ok || !res.body) throw new Error('Chat stream failed');
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]') return;
            try {
                const parsed = JSON.parse(data);
                if (parsed.token) yield parsed.token as string;
            } catch { /* skip malformed */ }
        }
    }
}

export interface FactorNotesResult {
    notes: {
        sleep: string;
        social_media: string;
        physical_activity: string;
        study: string;
        ai_usage: string;
        exam_pressure: string;
    };
}

export async function getFactorNotes(params: {
    sleep_pct: number; social_pct: number; activity_pct: number;
    study_pct: number; ai_pct: number; exam_pct: number;
    sleep_hours: number; social_hours: number; activity_min: number;
    study_hours: number; ai_hours: number; exam_pressure: number;
}): Promise<FactorNotesResult> {
    const res = await fetch(`${BASE}/chat/factor-notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error('Factor notes failed');
    return res.json();
}

export async function savePrediction(
    userId: string,
    date: string,
    result: PredictResult,
): Promise<void> {
    const res = await fetch(`${BASE}/users/${userId}/predictions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, ...result }),
    });
    if (!res.ok) throw new Error("Save prediction failed");
}

export async function listPredictions(
    userId: string,
    days = 30,
): Promise<(PredictResult & { date: string })[]> {
    const res = await fetch(`${BASE}/users/${userId}/predictions?days=${days}`);
    if (!res.ok) throw new Error("List predictions failed");
    return res.json();
}
