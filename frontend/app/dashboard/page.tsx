'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
    RadialBarChart, RadialBar, ResponsiveContainer,
    AreaChart, Area, XAxis, Tooltip,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
    Moon, Smartphone, Dumbbell, BookOpen, Cpu, GraduationCap,
    Calendar, Bot, ArrowRight, TrendingUp, TrendingDown, Minus,
} from 'lucide-react';
import { predict, getFactorNotes, FactorNotesResult } from '@/lib/api';
import { ALEX_INPUTS, DEMO_EXAMS, DEMO_WEEK, DEMO_AGENT_SUMMARY, DEMO_TOP_REC } from '@/lib/mockData';
import { PredictResult, PredictInput, Exam } from '@/lib/types';
import ExamCalendar from '@/components/exam-calendar';

// ── Translation maps ──────────────────────────────────────────────────────────
const PULSE_LABEL_BG: Record<string, string> = {
    'Excellent day': 'Чудесен ден', 'Good day': 'Добър ден',
    'Okay day': 'Нормален ден', 'Rough day': 'Тежък ден', 'Hard day': 'Много тежък ден',
};
const MH_LABEL_BG: Record<string, string> = {
    Normal: 'Нормално', Anxiety: 'Тревожност', Burnout: 'Прегаряне', Depression: 'Депресия',
};
const BURNOUT_BG: Record<string, string> = { Low: 'Нисък', Medium: 'Среден', High: 'Висок' };
const DIFF_BG: Record<string, string> = { Easy: 'Лесен', Medium: 'Среден', Hard: 'Труден' };
const DIFF_COLOR: Record<string, string> = {
    Easy: 'bg-green-100 text-green-700', Medium: 'bg-amber-100 text-amber-700', Hard: 'bg-red-100 text-red-700',
};

// ── Colour helpers ────────────────────────────────────────────────────────────
function pulseColor(s: number) {
    if (s >= 8.5) return '#10B981';
    if (s >= 7.0) return '#38BDF8';
    if (s >= 5.0) return '#7A6CDB';
    if (s >= 3.0) return '#F59E0B';
    return '#EF4444';
}
function barColor(pct: number) {
    if (pct < 40) return 'bg-red-400';
    if (pct < 60) return 'bg-amber-400';
    return 'bg-[#7A6CDB]';
}
function pctColor(pct: number) {
    if (pct < 40) return '#EF4444';
    if (pct < 60) return '#F59E0B';
    return '#10B981';
}
function greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Добро утро';
    if (h < 18) return 'Добър ден';
    return 'Добър вечер';
}

function todayKey() { return `predict_cache_${new Date().toISOString().slice(0, 10)}`; }

const FACTOR_META = [
    { key: 'sleep',            label: 'Сън',                 icon: Moon         },
    { key: 'social_media',     label: 'Социални мрежи',      icon: Smartphone   },
    { key: 'physical_activity',label: 'Физическа активност', icon: Dumbbell     },
    { key: 'study',            label: 'Учене',               icon: BookOpen     },
    { key: 'ai_usage',         label: 'AI инструменти',      icon: Cpu          },
    { key: 'exam_pressure',    label: 'Изпитен натиск',      icon: GraduationCap },
];

// ── Rule-based factor notes (always matches actual data) ─────────────────────
function computeFactorNotes(inp: PredictInput): FactorNotesResult['notes'] {
    const { sleep_hours: sl, social_media_hours: sm, physical_activity_min: act,
            study_hours: st, study_target, ai_usage_hours: ai, exam_pressure: ep } = inp;
    return {
        sleep:
            sl < 5.5 ? `Спиш само ${sl}ч — критично малко! Прибери телефона и легни сега.`
          : sl < 7   ? `${sl}ч сън е под нормата от 7ч. Опитай да легнеш 30 мин по-рано.`
          : sl < 9   ? `${sl}ч сън — точно в нормата. Поддържай този ритъм!`
          : `${sl}ч сън е много добре. Може да намалиш леко, ако се чувстваш сънлив.`,
        social_media:
            sm > 5   ? `${sm}ч в социалните мрежи е прекалено много. Постави лимит от 2ч.`
          : sm > 3   ? `${sm}ч в социалните мрежи — над нормата. Опитай да намалиш с 1ч.`
          : sm > 1.5 ? `${sm}ч в социалните мрежи е умерено. Добро ниво.`
          : `Само ${sm}ч — отличен самоконтрол!`,
        physical_activity:
            act < 10  ? `Само ${act} мин активност. Дори кратка разходка ще повиши концентрацията.`
          : act < 30  ? `${act} мин активност — добро начало. Стремеж към 30 мин.`
          : act < 60  ? `${act} мин физическа активност — много добре!`
          : `${act} мин активност — отлично! Тялото ти работи добре.`,
        study:
            st < study_target * 0.4  ? `Само ${st}ч учене от цел ${study_target}ч. Планирай 2-3 фокусни сесии утре.`
          : st < study_target * 0.8  ? `${st}ч от ${study_target}ч цел — близо! Още малко усилие.`
          : st >= study_target       ? `${st}ч учене — целта изпълнена! Заслужаваш почивка.`
          : `${st}ч учене — добре напредваш.`,
        ai_usage:
            ai > 6   ? `${ai}ч с AI е много! Реши поне 2 задачи сам преди да питаш AI.`
          : ai > 4   ? `${ai}ч AI — горна граница. Внимавай да не разчиташ прекалено.`
          : ai > 2   ? `${ai}ч AI е умерено. Поддържай здравословен баланс.`
          : `${ai}ч AI — добър баланс между самостоятелна работа и помощ.`,
        exam_pressure:
            ep >= 8  ? `Натиск ${ep}/10 — много висок! Раздели материала на части и учи по малко всеки ден.`
          : ep >= 5  ? `Натиск ${ep}/10 — умерен. Продължавай редовно и ще се справиш.`
          : ep >= 2  ? `Натиск ${ep}/10 — нисък. Добра позиция преди изпитите.`
          : `Без изпитен натиск момента. Добро за почивка и основи.`,
    };
}

const cv = {
    hidden: { opacity: 0, y: 14 },
    visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.3 } }),
};

// ── Prediction box component ──────────────────────────────────────────────────
function PredBox({
    title, bigText, bigColor, i,
}: { title: string; bigText: string; bigColor: string; i: number }) {
    return (
        <motion.div custom={i} variants={cv} initial="hidden" animate="visible">
            <Card className="border-[#E6E1F2] bg-white h-full">
                <CardContent className="pt-5 pb-5 flex flex-col items-center text-center">
                    <p className="text-xs font-medium text-[#6E6688] mb-3 uppercase tracking-wide">{title}</p>
                    <p className="text-3xl font-black leading-none" style={{ color: bigColor }}>{bigText}</p>
                </CardContent>
            </Card>
        </motion.div>
    );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
    const [result, setResult]           = useState<PredictResult | null>(null);
    const [inputs, setInputs]           = useState<PredictInput>(ALEX_INPUTS);
    const [exams, setExams]             = useState<Exam[]>(DEMO_EXAMS);
    const [loading, setLoading]         = useState(true);
    const [name, setName]               = useState('Алекс');
    const [calendarDate, setCalendarDate] = useState('');
    const [factorNotes, setFactorNotes] = useState<FactorNotesResult['notes'] | null>(null);
    const [notesLoading, setNotesLoading] = useState(false);

    const loadDashboard = useCallback(async () => {
        const n = localStorage.getItem('user_name');
        if (n) setName(n.split(' ')[0]);
        const examData = localStorage.getItem('exam_list');
        if (examData) { try { setExams(JSON.parse(examData)); } catch { /* keep defaults */ } }

        const cached = localStorage.getItem(todayKey());
        if (cached) {
            const r: PredictResult = JSON.parse(cached);
            setResult(r);
            const raw = localStorage.getItem('user_inputs');
            const inp: PredictInput = raw ? JSON.parse(raw) : ALEX_INPUTS;
            setInputs(inp);
            // Set rule-based notes immediately so content always shows
            setFactorNotes(computeFactorNotes(inp));
            setLoading(false);
            fetchFactorNotes(r, inp); // try to enhance with AI notes async
            return;
        }
        const raw = localStorage.getItem('user_inputs');
        const inp: PredictInput = raw ? JSON.parse(raw) : ALEX_INPUTS;
        setInputs(inp);
        setFactorNotes(computeFactorNotes(inp)); // immediate rule-based notes
        try {
            const r = await predict(inp);
            setResult(r);
            localStorage.setItem(todayKey(), JSON.stringify(r));
            fetchFactorNotes(r, inp); // enhance with AI notes
        } catch { /* show error state */ }
        setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        loadDashboard();
        window.addEventListener('parallax:checkin-done', loadDashboard);
        return () => window.removeEventListener('parallax:checkin-done', loadDashboard);
    }, [loadDashboard]);

    async function fetchFactorNotes(r: PredictResult, inp: PredictInput) {
        const cacheKey = `factor_notes_${todayKey().slice(-10)}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) { setFactorNotes(JSON.parse(cached)); return; }
        setNotesLoading(true);
        try {
            const sleepPct    = Math.min(100, (inp.sleep_hours / 9) * 100);
            const socialPct   = Math.max(0, (1 - inp.social_media_hours / 8) * 100);
            const activityPct = Math.min(100, (inp.physical_activity_min / 60) * 100);
            const studyPct    = Math.min(100, (inp.study_hours / (inp.study_target || 3)) * 100);
            const aiPct       = Math.max(0, (1 - inp.ai_usage_hours / 8) * 100);
            const examPct     = Math.max(0, (1 - inp.exam_pressure / 10) * 100);
            const res = await getFactorNotes({
                sleep_pct: sleepPct, social_pct: socialPct, activity_pct: activityPct,
                study_pct: studyPct, ai_pct: aiPct, exam_pct: examPct,
                sleep_hours: inp.sleep_hours, social_hours: inp.social_media_hours,
                activity_min: inp.physical_activity_min, study_hours: inp.study_hours,
                ai_hours: inp.ai_usage_hours, exam_pressure: inp.exam_pressure,
            });
            setFactorNotes(res.notes);
            localStorage.setItem(cacheKey, JSON.stringify(res.notes));
        } catch { /* notes unavailable */ }
        setNotesLoading(false);
    }

    const today    = new Date().toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' });
    const sparkData = DEMO_WEEK.labels.map((label, i) => ({ label, score: DEMO_WEEK.scores[i] }));

    const factors = result ? [
        { key: 'sleep',             pct: Math.min(100, (inputs.sleep_hours / 9) * 100) },
        { key: 'social_media',      pct: Math.max(0, (1 - inputs.social_media_hours / 8) * 100) },
        { key: 'physical_activity', pct: Math.min(100, (inputs.physical_activity_min / 60) * 100) },
        { key: 'study',             pct: Math.min(100, (inputs.study_hours / (inputs.study_target || 3)) * 100) },
        { key: 'ai_usage',          pct: Math.max(0, (1 - inputs.ai_usage_hours / 8) * 100) },
        { key: 'exam_pressure',     pct: Math.max(0, (1 - inputs.exam_pressure / 10) * 100) },
    ] : [];

    const gaugeScore = result?.daily_pulse_score ?? 0;
    const gaugeData  = [{ name: 'score', value: gaugeScore, fill: pulseColor(gaugeScore) }];

    const stressPct   = result ? Math.round(result.stress_probability * 100) : 0;
    const stressColor = stressPct > 60 ? '#EF4444' : stressPct > 40 ? '#F59E0B' : '#10B981';
    const mhColor     = { Normal: '#10B981', Anxiety: '#F59E0B', Burnout: '#F97316', Depression: '#EF4444' }[result?.mental_health_condition ?? ''] ?? '#6E6688';
    const boColor     = { Low: '#10B981', Medium: '#F59E0B', High: '#EF4444' }[result?.burnout_risk ?? ''] ?? '#6E6688';

    function trendIcon(pct: number) {
        if (pct >= 65) return <TrendingUp size={12} className="text-green-500" />;
        if (pct >= 40) return <Minus size={12} className="text-amber-500" />;
        return <TrendingDown size={12} className="text-red-500" />;
    }

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#2A2540]">{greeting()}, {name}</h1>
                <p className="text-[#6E6688] text-sm mt-0.5 capitalize">{today}</p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="text-center space-y-2">
                        <div className="w-10 h-10 border-[3px] border-[#7A6CDB] border-t-transparent rounded-full animate-spin mx-auto" />
                        <p className="text-sm text-[#6E6688]">Анализирам...</p>
                    </div>
                </div>
            ) : result ? (
                <div className="space-y-5">
                    {/* ── AI card at TOP ─────────────────────────────────── */}
                    <motion.div custom={0} variants={cv} initial="hidden" animate="visible">
                        <div className="rounded-2xl bg-gradient-to-br from-[#7A6CDB] to-[#5B4EBB] p-5 text-white shadow-lg shadow-[#7A6CDB]/20">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                                    <Bot size={14} className="text-white" />
                                </div>
                                <span className="font-semibold text-sm opacity-90">AI Анализ за деня</span>
                            </div>
                            <p className="text-sm leading-relaxed opacity-90 mb-3">{DEMO_AGENT_SUMMARY}</p>
                            <div className="bg-white/15 rounded-xl px-4 py-2.5 mb-4 border border-white/20">
                                <p className="text-sm font-semibold">{DEMO_TOP_REC}</p>
                            </div>
                            <Link href="/chat">
                                <Button className="bg-white text-[#7A6CDB] hover:bg-white/90 font-semibold gap-2 w-full sm:w-auto">
                                    Задай въпрос на AI
                                    <ArrowRight size={15} />
                                </Button>
                            </Link>
                        </div>
                    </motion.div>

                    {/* ── Pulse + sparkline ──────────────────────────────── */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <motion.div custom={1} variants={cv} initial="hidden" animate="visible">
                            <Card className="border-[#E6E1F2] bg-white h-full">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-[#2A2540] text-base">Дневен резултат</CardTitle>
                                </CardHeader>
                                <CardContent className="flex flex-col items-center">
                                    <div className="w-44 h-44">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadialBarChart innerRadius="60%" outerRadius="100%" startAngle={210} endAngle={-30}
                                                data={[{ value: 10, fill: '#F0EEFA' }, ...gaugeData]}>
                                                <RadialBar dataKey="value" cornerRadius={6} background={false} />
                                            </RadialBarChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="-mt-14 text-center">
                                        <span className="text-5xl font-bold" style={{ color: pulseColor(gaugeScore) }}>{gaugeScore}</span>
                                        <span className="text-[#6E6688] text-lg">/10</span>
                                    </div>
                                    <p className="mt-3 text-sm font-semibold text-[#6E6688]">
                                        {PULSE_LABEL_BG[result.pulse_label] ?? result.pulse_label}
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>

                        <motion.div custom={2} variants={cv} initial="hidden" animate="visible">
                            <Card className="border-[#E6E1F2] bg-white h-full">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-[#2A2540] text-base">7-дневна история</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <ResponsiveContainer width="100%" height={160}>
                                        <AreaChart data={sparkData}>
                                            <defs>
                                                <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#7A6CDB" stopOpacity={0.2} />
                                                    <stop offset="95%" stopColor="#7A6CDB" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6E6688' }} axisLine={false} tickLine={false} />
                                            <Tooltip contentStyle={{ border: '1px solid #E6E1F2', borderRadius: 8, fontSize: 12 }}
                                                formatter={(v) => [`${v}/10`, 'Резултат']} />
                                            <Area type="monotone" dataKey="score" stroke="#7A6CDB" strokeWidth={2.5}
                                                fill="url(#pg)" dot={{ fill: '#7A6CDB', r: 3 }} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    {/* ── Prediction boxes — 3 cols, no sub-text ────────── */}
                    <div className="grid grid-cols-3 gap-3">
                        <PredBox i={3} title="Стрес" bigColor={stressColor} bigText={`${stressPct}%`} />
                        <PredBox i={4} title="Психично здраве" bigColor={mhColor}
                            bigText={MH_LABEL_BG[result.mental_health_condition] ?? result.mental_health_condition} />
                        <PredBox i={5} title="Burnout" bigColor={boColor}
                            bigText={BURNOUT_BG[result.burnout_risk] ?? result.burnout_risk} />
                    </div>

                    {/* ── Upcoming exams + interactive calendar ──────────── */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <motion.div custom={7} variants={cv} initial="hidden" animate="visible">
                            <Card className="border-[#E6E1F2] bg-white h-full">
                                <CardHeader className="pb-2">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-[#2A2540] text-base flex items-center gap-2">
                                            <Calendar size={16} className="text-[#7A6CDB]" />
                                            {calendarDate
                                                ? `Изпити на ${calendarDate}`
                                                : 'Предстоящи изпити'}
                                        </CardTitle>
                                        {calendarDate && (
                                            <button
                                                onClick={() => setCalendarDate('')}
                                                className="text-xs text-[#7A6CDB] hover:underline"
                                            >
                                                Всички →
                                            </button>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {(() => {
                                        const shown = calendarDate
                                            ? exams.filter(e => e.date === calendarDate)
                                            : exams.slice(0, 4);
                                        return shown.length > 0 ? (
                                            shown.map((exam, i) => (
                                                <div key={exam.id}>
                                                    {i > 0 && <Separator className="my-1.5" />}
                                                    <div className="flex items-center justify-between py-1.5">
                                                        <div>
                                                            <p className="font-medium text-[#2A2540] text-sm">{exam.subject}</p>
                                                            <p className="text-xs text-[#6E6688]">
                                                                {exam.date}{exam.time ? ` в ${exam.time}` : ''} · {exam.daysAway} дни
                                                            </p>
                                                        </div>
                                                        <Badge className={`${DIFF_COLOR[exam.difficulty]} border-0 text-xs`}>
                                                            {DIFF_BG[exam.difficulty]}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-[#6E6688] text-center py-3">
                                                {calendarDate ? 'Няма изпити на тази дата.' : <>Няма изпити. <Link href="/schedule" className="text-[#7A6CDB]">Добави →</Link></>}
                                            </p>
                                        );
                                    })()}
                                </CardContent>
                            </Card>
                        </motion.div>

                        <motion.div custom={8} variants={cv} initial="hidden" animate="visible">
                            <ExamCalendar
                                exams={exams}
                                selectedDate={calendarDate}
                                onSelect={date => setCalendarDate(prev => prev === date ? '' : date)}
                            />
                        </motion.div>
                    </div>

                    {/* ── Factors with % + AI notes ───────────────────────── */}
                    <motion.div custom={9} variants={cv} initial="hidden" animate="visible">
                        <Card className="border-[#E6E1F2] bg-white">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-[#2A2540] text-base flex items-center gap-2">
                                    <TrendingUp size={16} className="text-[#7A6CDB]" />
                                    Фактори на деня
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="divide-y divide-[#E6E1F2]">
                                    {factors.map(({ key, pct }) => {
                                        const meta = FACTOR_META.find(f => f.key === key)!;
                                        const Icon = meta.icon;
                                        const note = factorNotes ? factorNotes[key as keyof typeof factorNotes] : null;
                                        return (
                                            <div key={key} className="py-3 first:pt-0 last:pb-0">
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <div className="flex items-center gap-2 text-sm font-medium text-[#2A2540]">
                                                        <Icon size={14} className="text-[#6E6688]" />
                                                        {meta.label}
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        {trendIcon(pct)}
                                                        <span className="text-sm font-bold tabular-nums" style={{ color: pctColor(pct) }}>
                                                            {Math.round(pct)}%
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="h-2 bg-[#F6F4FB] rounded-full overflow-hidden mb-2">
                                                    <motion.div
                                                        className={`h-full rounded-full ${barColor(pct)}`}
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${pct}%` }}
                                                        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.3 }}
                                                    />
                                                </div>
                                                <p className="text-xs text-[#6E6688] leading-relaxed">
                                                    {note ?? '—'}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            ) : (
                <div className="text-center py-20 text-[#6E6688]">
                    <p className="mb-4">Не може да се зареди. Работи ли бекендът?</p>
                    <code className="text-xs bg-white border border-[#E6E1F2] px-3 py-1 rounded">
                        cd backend && uvicorn main:app --reload --port 8000
                    </code>
                </div>
            )}
        </div>
    );
}
