'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, ArrowLeft, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import ExamCalendar from '@/components/exam-calendar';
import { predict, upsertUser, upsertExam, savePrediction, saveHealthSummary } from '@/lib/api';
import { Exam, PredictInput, MockImportSummary, StudySchedule } from '@/lib/types';

const DIFF_COLOR: Record<string, string> = {
    Easy: 'bg-green-100 text-green-700',
    Medium: 'bg-amber-100 text-amber-700',
    Hard: 'bg-red-100 text-red-700',
};
const DIFF_BG: Record<string, string> = { Easy: 'Лесен', Medium: 'Среден', Hard: 'Труден' };
const STUDY_DAYS: { key: keyof StudySchedule; label: string }[] = [
    { key: 'mon', label: 'Понеделник' }, { key: 'tue', label: 'Вторник' },
    { key: 'wed', label: 'Сряда' },     { key: 'thu', label: 'Четвъртък' },
    { key: 'fri', label: 'Петък' },     { key: 'sat', label: 'Събота' },
    { key: 'sun', label: 'Неделя' },
];
const DEFAULT_STUDY: StudySchedule = { mon: 3, tue: 3, wed: 2, thu: 3, fri: 2, sat: 4, sun: 1 };

function computeExamPressure(exams: Exam[]): number {
    const today = new Date();
    const w: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };
    let p = 0;
    for (const exam of exams) {
        const daysAway = Math.ceil((new Date(exam.date).getTime() - today.getTime()) / 86400000);
        if (daysAway >= 0 && daysAway <= 14) p += w[exam.difficulty] * ((14 - daysAway) / 14);
    }
    return Math.min(10, +(p * 2).toFixed(1));
}

function computeDaysAway(dateStr: string) {
    const d = new Date(dateStr);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.ceil((d.getTime() - today.getTime()) / 86400000);
}

function newId() {
    return typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

function StepBar({ step }: { step: number }) {
    return (
        <div className="flex items-center gap-2 mb-8">
            {[1, 2, 3].map(i => (
                <div key={i} className="h-2 flex-1 rounded-full bg-[#7A6CDB]" />
            ))}
        </div>
    );
}

export default function OnboardingSchedulePage() {
    const router = useRouter();
    const [exams, setExams]               = useState<Exam[]>([]);
    const [subject, setSubject]           = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [difficulty, setDifficulty]     = useState<'Easy'|'Medium'|'Hard'>('Medium');
    const [studySchedule, setStudySchedule] = useState<StudySchedule>(DEFAULT_STUDY);
    const [loading, setLoading]           = useState(false);

    const weeklyAvg = +(Object.values(studySchedule).reduce((a, b) => a + b, 0) / 7).toFixed(1);

    function addExam() {
        if (!subject.trim() || !selectedDate) return;
        setExams(prev => [...prev, {
            id: newId(), subject: subject.trim(), date: selectedDate, difficulty,
            daysAway: computeDaysAway(selectedDate),
        }]);
        setSubject(''); setSelectedDate(''); setDifficulty('Medium');
    }

    async function finish() {
        setLoading(true);
        const today = new Date().toISOString().slice(0, 10);
        const userId = newId();
        try {
            const profileRaw = localStorage.getItem('onboarding_profile');
            const profile = profileRaw ? JSON.parse(profileRaw) : {};
            const healthRaw = localStorage.getItem('health_summary');
            const health: MockImportSummary = healthRaw
                ? JSON.parse(healthRaw)
                : { sleep_avg: 6.5, social_media_avg: 3.5, activity_avg_min: 30, screen_time_avg: 7 };

            const majorMap: Record<string, string> = {
                'Компютърни науки': 'STEM', 'Математика': 'STEM', 'Инженерство': 'STEM',
                'Бизнес': 'Business', 'Изкуство': 'Arts', 'Медицина': 'Medical',
            };
            const majorKey = majorMap[profile.major] ?? 'STEM';

            const inputs: PredictInput = {
                sleep_hours:           health.sleep_avg,
                sleep_quality:         6.0,
                social_media_hours:    health.social_media_avg,
                physical_activity_min: health.activity_avg_min,
                study_hours:           weeklyAvg,
                study_target:          weeklyAvg,
                exam_pressure:         computeExamPressure(exams),
                ai_usage_hours:        (profile.ai_dependency ?? 5) / 3,
                weekly_genai_hours:    (profile.ai_dependency ?? 5) * 2,
                mood:                  3,
                attended_class:        true,
                student_type:          profile.student_type ?? 'college',
                major:                 majorKey,
                year:                  profile.year ?? 'Junior',
                gender:                profile.gender ?? 'Male',
                ai_dependency:         profile.ai_dependency ?? 5,
                primary_use_case:      profile.primary_use_case ?? 'Debugging/Troubleshooting',
                month:                 new Date().getMonth() + 1,
            };

            const result = await predict(inputs);
            localStorage.setItem('user_id', userId);
            localStorage.setItem('user_name', profile.name ?? 'Студент');
            localStorage.setItem('onboarding_done', 'true');
            localStorage.setItem('user_inputs', JSON.stringify(inputs));
            localStorage.setItem(`predict_cache_${today}`, JSON.stringify(result));
            localStorage.setItem('exam_list', JSON.stringify(exams));
            localStorage.setItem('study_schedule', JSON.stringify(studySchedule));

            await upsertUser({ id: userId, ...profile, major: majorKey });
            await saveHealthSummary(userId, health);
            for (const exam of exams) await upsertExam(userId, exam).catch(() => {});
            await savePrediction(userId, today, result).catch(() => {});
        } catch { /* proceed anyway */ }
        setLoading(false);
        router.push('/dashboard');
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#F6F4FB]">
                <div className="text-center">
                    <Brain size={48} className="text-[#7A6CDB] mx-auto mb-3 animate-pulse" />
                    <p className="text-[#6E6688] text-lg">Изграждам първия ти анализ...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F6F4FB] flex items-start justify-center p-4 md:p-8">
            <div className="w-full max-w-lg">
                <StepBar step={3} />
                <p className="text-xs text-[#6E6688] mb-1">Стъпка 3 от 3</p>
                <h1 className="text-2xl font-bold text-[#2A2540] mb-2">Добави изпитите си</h1>
                <p className="text-[#6E6688] text-sm mb-6">
                    Ще използваме датите на изпитите, за да изчислим натиска ти.
                </p>

                {/* Calendar picker */}
                <div className="mb-4">
                    <ExamCalendar
                        exams={exams}
                        selectedDate={selectedDate}
                        onSelect={setSelectedDate}
                    />
                </div>

                {/* Add exam form */}
                <Card className="border-[#E6E1F2] bg-white mb-4">
                    <CardContent className="pt-4 pb-4 space-y-3">
                        <div className="space-y-1.5">
                            <Label>Предмет</Label>
                            <Input
                                value={subject}
                                onChange={e => setSubject(e.target.value)}
                                placeholder="Напр. Математика"
                                className="bg-white"
                            />
                        </div>
                        {selectedDate && (
                            <p className="text-xs text-[#6E6688]">
                                Дата: <span className="font-medium text-[#2A2540]">{selectedDate}</span>
                            </p>
                        )}
                        <div className="flex gap-2">
                            {(['Easy','Medium','Hard'] as const).map(d => (
                                <button key={d} onClick={() => setDifficulty(d)}
                                    className={`flex-1 py-2 rounded-lg text-sm font-semibold border-2 transition-colors ${
                                        difficulty === d
                                            ? 'bg-[#7A6CDB] text-white border-[#7A6CDB]'
                                            : 'bg-white text-[#6E6688] border-[#E6E1F2] hover:border-[#9D8DF1]'
                                    }`}
                                >{DIFF_BG[d]}</button>
                            ))}
                        </div>
                        <Button
                            size="sm"
                            className="w-full gap-1.5"
                            disabled={!subject.trim() || !selectedDate}
                            onClick={addExam}
                        >
                            <Plus size={14} />
                            Добави изпит
                        </Button>
                    </CardContent>
                </Card>

                {/* Exam list */}
                {exams.length > 0 && (
                    <Card className="border-[#E6E1F2] bg-white mb-4">
                        <CardHeader className="pb-2"><CardTitle className="text-sm text-[#2A2540]">Добавени изпити</CardTitle></CardHeader>
                        <CardContent className="space-y-1">
                            {exams.map((e, i) => (
                                <div key={e.id}>
                                    {i > 0 && <Separator className="my-1.5" />}
                                    <div className="flex items-center justify-between py-1">
                                        <div>
                                            <p className="text-sm font-medium text-[#2A2540]">{e.subject}</p>
                                            <p className="text-xs text-[#6E6688]">{e.date}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge className={`${DIFF_COLOR[e.difficulty]} border-0 text-xs`}>{DIFF_BG[e.difficulty]}</Badge>
                                            <Button variant="ghost" size="icon-sm"
                                                onClick={() => setExams(prev => prev.filter(x => x.id !== e.id))}
                                                className="text-[#EF4444] hover:bg-red-50"
                                            >
                                                <Trash2 size={13} />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Study schedule */}
                <Card className="border-[#E6E1F2] bg-white mb-6">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-[#2A2540]">
                            Колко часа ще учиш всеки ден?
                        </CardTitle>
                        <p className="text-xs text-[#6E6688]">Средно {weeklyAvg} ч/ден — общо {Object.values(studySchedule).reduce((a,b)=>a+b,0)} ч/седмица</p>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                        {STUDY_DAYS.map(({ key, label }) => (
                            <div key={key} className="flex items-center gap-3">
                                <span className="text-sm text-[#2A2540] w-28 shrink-0">{label}</span>
                                <Input
                                    type="number" min={0} max={12} step={0.5}
                                    value={studySchedule[key]}
                                    onChange={e => setStudySchedule(s => ({ ...s, [key]: +e.target.value }))}
                                    className="w-20 bg-white"
                                />
                                <span className="text-xs text-[#6E6688]">ч</span>
                                <div className="flex-1 h-2 bg-[#F6F4FB] rounded-full overflow-hidden">
                                    <div className="h-full bg-[#7A6CDB] rounded-full transition-all"
                                        style={{ width: `${Math.min(100, (studySchedule[key] / 8) * 100)}%` }} />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 gap-1.5" onClick={() => router.push('/onboarding/import')}>
                        <ArrowLeft size={14} />
                        Назад
                    </Button>
                    <Button className="flex-1" onClick={finish}>
                        Готово, да тръгваме! →
                    </Button>
                </div>
            </div>
        </div>
    );
}
