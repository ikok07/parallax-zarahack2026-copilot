// lib/historyStorage.ts
// Manages per-day history entries in localStorage.
// Real entries (from check-ins) take priority over demo baseline data.

export interface HistoryEntry {
    date: string;
    isoDate: string;
    pulseScore: number | null;
    sleepHours: number | null;
    socialMediaHours: number | null;
    stressProbability: number | null;
    aiUsageHours: number | null;
}

// Static demo baseline values — 30 days, index 0 = 29 days ago, index 29 = today
const DEMO_BASE: Omit<HistoryEntry, 'date' | 'isoDate'>[] = [
    { pulseScore: 7.8, sleepHours: 7.5, socialMediaHours: 2.1, stressProbability: 0.22, aiUsageHours: 1.2 },
    { pulseScore: 7.4, sleepHours: 7.2, socialMediaHours: 2.4, stressProbability: 0.25, aiUsageHours: 1.5 },
    { pulseScore: 8.1, sleepHours: 8.0, socialMediaHours: 1.8, stressProbability: 0.18, aiUsageHours: 1.0 },
    { pulseScore: 7.6, sleepHours: 7.0, socialMediaHours: 2.6, stressProbability: 0.28, aiUsageHours: 1.8 },
    { pulseScore: 7.9, sleepHours: 7.8, socialMediaHours: 2.0, stressProbability: 0.20, aiUsageHours: 1.3 },
    { pulseScore: 7.2, sleepHours: 6.8, socialMediaHours: 3.0, stressProbability: 0.32, aiUsageHours: 2.1 },
    { pulseScore: 6.9, sleepHours: 6.5, socialMediaHours: 3.2, stressProbability: 0.35, aiUsageHours: 2.4 },
    { pulseScore: 7.1, sleepHours: 7.0, socialMediaHours: 2.8, stressProbability: 0.30, aiUsageHours: 2.2 },
    { pulseScore: 6.8, sleepHours: 6.5, socialMediaHours: 3.5, stressProbability: 0.38, aiUsageHours: 2.8 },
    { pulseScore: 7.3, sleepHours: 7.2, socialMediaHours: 2.5, stressProbability: 0.27, aiUsageHours: 2.0 },
    { pulseScore: 6.6, sleepHours: 6.2, socialMediaHours: 3.8, stressProbability: 0.42, aiUsageHours: 3.0 },
    { pulseScore: 6.4, sleepHours: 6.0, socialMediaHours: 4.0, stressProbability: 0.45, aiUsageHours: 3.2 },
    { pulseScore: 7.0, sleepHours: 7.1, socialMediaHours: 2.9, stressProbability: 0.33, aiUsageHours: 2.5 },
    { pulseScore: 6.7, sleepHours: 6.4, socialMediaHours: 3.6, stressProbability: 0.40, aiUsageHours: 3.1 },
    { pulseScore: 6.3, sleepHours: 6.0, socialMediaHours: 4.2, stressProbability: 0.48, aiUsageHours: 3.4 },
    { pulseScore: 6.1, sleepHours: 5.8, socialMediaHours: 4.5, stressProbability: 0.52, aiUsageHours: 3.6 },
    { pulseScore: 5.8, sleepHours: 5.5, socialMediaHours: 4.8, stressProbability: 0.58, aiUsageHours: 3.8 },
    { pulseScore: 6.5, sleepHours: 6.8, socialMediaHours: 3.2, stressProbability: 0.44, aiUsageHours: 3.0 },
    { pulseScore: 6.0, sleepHours: 5.7, socialMediaHours: 4.6, stressProbability: 0.55, aiUsageHours: 3.7 },
    { pulseScore: 5.6, sleepHours: 5.4, socialMediaHours: 4.9, stressProbability: 0.61, aiUsageHours: 4.0 },
    { pulseScore: 5.4, sleepHours: 5.2, socialMediaHours: 5.1, stressProbability: 0.65, aiUsageHours: 4.2 },
    { pulseScore: 5.7, sleepHours: 5.6, socialMediaHours: 4.3, stressProbability: 0.60, aiUsageHours: 3.9 },
    { pulseScore: 5.2, sleepHours: 5.0, socialMediaHours: 5.2, stressProbability: 0.68, aiUsageHours: 4.5 },
    { pulseScore: 4.9, sleepHours: 4.8, socialMediaHours: 5.5, stressProbability: 0.72, aiUsageHours: 4.8 },
    { pulseScore: 5.1, sleepHours: 5.1, socialMediaHours: 4.8, stressProbability: 0.67, aiUsageHours: 4.3 },
    { pulseScore: 5.5, sleepHours: 5.4, socialMediaHours: 4.4, stressProbability: 0.62, aiUsageHours: 3.8 },
    { pulseScore: 5.3, sleepHours: 5.3, socialMediaHours: 4.6, stressProbability: 0.64, aiUsageHours: 4.0 },
    { pulseScore: 5.9, sleepHours: 5.7, socialMediaHours: 4.1, stressProbability: 0.57, aiUsageHours: 3.7 },
    { pulseScore: 6.2, sleepHours: 5.9, socialMediaHours: 4.0, stressProbability: 0.54, aiUsageHours: 3.5 },
    { pulseScore: 5.7, sleepHours: 5.5, socialMediaHours: 4.2, stressProbability: 0.53, aiUsageHours: 3.5 },
];

function isoDateOf(daysBack: number): string {
    const d = new Date();
    d.setDate(d.getDate() - daysBack);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function displayDate(iso: string): string {
    // Parse without timezone shift: 'YYYY-MM-DD' → local midnight
    const [y, m, day] = iso.split('-').map(Number);
    return new Date(y, m - 1, day).toLocaleDateString('bg-BG', { day: 'numeric', month: 'short' });
}

/** Save a real check-in entry for today into localStorage. */
export function saveHistoryEntry(data: Omit<HistoryEntry, 'date' | 'isoDate'>) {
    const iso = isoDateOf(0);
    const stored: Record<string, Omit<HistoryEntry, 'date' | 'isoDate'>> =
        JSON.parse(localStorage.getItem('history_entries') ?? '{}');
    stored[iso] = data;
    localStorage.setItem('history_entries', JSON.stringify(stored));
}

/**
 * Build a `days`-long history ending today.
 * Real entries from localStorage override demo baseline values.
 */
export function getHistory(days: number): HistoryEntry[] {
    const stored: Record<string, Omit<HistoryEntry, 'date' | 'isoDate'>> =
        JSON.parse(typeof window !== 'undefined' ? (localStorage.getItem('history_entries') ?? '{}') : '{}');

    return Array.from({ length: days }, (_, i) => {
        const daysBack = days - 1 - i;
        const iso      = isoDateOf(daysBack);
        const isToday  = daysBack === 0;
        // Map to the 30-day demo baseline (clamp to available range)
        const demoIdx  = DEMO_BASE.length - 1 - Math.min(daysBack, DEMO_BASE.length - 1);
        // Today only shows real data — no demo placeholder for today
        const demo     = isToday ? null : DEMO_BASE[demoIdx];
        const real     = stored[iso] ?? undefined;
        const values   = real ?? demo;
        return {
            date:    displayDate(iso),
            isoDate: iso,
            // Use null-safe values so Recharts shows gaps for missing today
            pulseScore:        values?.pulseScore        ?? null,
            sleepHours:        values?.sleepHours        ?? null,
            socialMediaHours:  values?.socialMediaHours  ?? null,
            stressProbability: values?.stressProbability ?? null,
            aiUsageHours:      values?.aiUsageHours      ?? null,
        } as HistoryEntry;
    });
}
