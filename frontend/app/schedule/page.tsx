'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, Clock, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import ScheduleCalendar from '@/components/schedule-calendar';
import { DEMO_EXAMS } from '@/lib/mockData';
import { upsertExam, deleteExam, listExams } from '@/lib/api';
import { Exam, StudySchedule } from '@/lib/types';

const DIFF_COLOR: Record<string, string> = {
    Easy: 'bg-green-100 text-green-700', Medium: 'bg-amber-100 text-amber-700', Hard: 'bg-red-100 text-red-700',
};
const DIFF_BG: Record<string, string> = { Easy: 'Лесен', Medium: 'Среден', Hard: 'Труден' };
const STUDY_DAYS: { key: keyof StudySchedule; label: string }[] = [
    { key: 'mon', label: 'Понеделник' }, { key: 'tue', label: 'Вторник' },
    { key: 'wed', label: 'Сряда' },     { key: 'thu', label: 'Четвъртък' },
    { key: 'fri', label: 'Петък' },     { key: 'sat', label: 'Събота' },
    { key: 'sun', label: 'Неделя' },
];
const DEFAULT_STUDY: StudySchedule = { mon: 3, tue: 3, wed: 2, thu: 3, fri: 2, sat: 4, sun: 1 };

function computeDaysAway(d: string) {
    const today = new Date(); today.setHours(0,0,0,0);
    return Math.ceil((new Date(d).getTime() - today.getTime()) / 86400000);
}

function newId() {
    return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

export default function SchedulePage() {
    const [exams, setExams]                   = useState<Exam[]>([]);
    const [studySchedule, setStudySchedule]   = useState<StudySchedule>(DEFAULT_STUDY);
    const [selectedDate, setSelectedDate]     = useState('');
    const [uid, setUid]                       = useState<string | null>(null);
    const [studySaved, setStudySaved]         = useState(false);
    const [activeTab, setActiveTab]           = useState('calendar');

    // Exam form state
    const [subject,     setSubject]     = useState('');
    const [examDate,    setExamDate]    = useState('');
    const [examTime,    setExamTime]    = useState('09:00');
    const [difficulty,  setDifficulty]  = useState<'Easy'|'Medium'|'Hard'>('Medium');
    const [description, setDescription] = useState('');

    useEffect(() => {
        const id = localStorage.getItem('user_id');
        setUid(id);
        if (id && id !== 'demo-alex-chen') {
            listExams(id).then(rows => setExams(rows.length ? rows : loadLocalExams())).catch(() => setExams(loadLocalExams()));
        } else {
            setExams(loadLocalExams());
        }
        const raw = localStorage.getItem('study_schedule');
        if (raw) setStudySchedule(JSON.parse(raw));
    }, []);

    function loadLocalExams() {
        const raw = localStorage.getItem('exam_list');
        return raw ? JSON.parse(raw) : DEMO_EXAMS;
    }

    function persistExams(updated: Exam[]) {
        setExams(updated);
        localStorage.setItem('exam_list', JSON.stringify(updated));
    }

    async function addExam() {
        if (!subject.trim() || !examDate) return;
        const exam: Exam = {
            id: newId(), subject: subject.trim(), date: examDate,
            time: examTime, difficulty, description: description.trim() || undefined,
            daysAway: computeDaysAway(examDate),
        };
        persistExams([...exams, exam]);
        if (uid && uid !== 'demo-alex-chen') await upsertExam(uid, exam).catch(() => {});
        setSubject(''); setExamDate(''); setExamTime('09:00'); setDifficulty('Medium'); setDescription('');
    }

    async function removeExam(id: string) {
        persistExams(exams.filter(e => e.id !== id));
        if (uid && uid !== 'demo-alex-chen') await deleteExam(uid, id).catch(() => {});
    }

    function saveStudy() {
        localStorage.setItem('study_schedule', JSON.stringify(studySchedule));
        setStudySaved(true);
        setTimeout(() => setStudySaved(false), 2000);
    }

    const totalWeekHours = Object.values(studySchedule).reduce((a, b) => a + b, 0);

    // When a date is selected on the calendar in exam tab, update the form
    function handleCalendarDateSelect(date: string) {
        setSelectedDate(date);
        setExamDate(date);
    }

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto">
            <h1 className="text-2xl font-bold text-[#2A2540] mb-6">Моят График</h1>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-6">
                    <TabsTrigger value="calendar">Календар</TabsTrigger>
                    <TabsTrigger value="exams">Изпити</TabsTrigger>
                    <TabsTrigger value="study">Учене</TabsTrigger>
                </TabsList>

                {/* ── Календар tab ─────────────────────────────────────────── */}
                <TabsContent value="calendar">
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                        <ScheduleCalendar
                            exams={exams}
                            studySchedule={studySchedule}
                            selectedDate={selectedDate}
                            onSelectDate={date => { setSelectedDate(date); setActiveTab('exams'); setExamDate(date); }}
                            readOnly={false}
                        />
                        <p className="text-xs text-[#6E6688] text-center mt-3">
                            Кликни на дата, за да добавиш изпит за нея.
                        </p>
                    </motion.div>
                </TabsContent>

                {/* ── Изпити tab ───────────────────────────────────────────── */}
                <TabsContent value="exams">
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
                        className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                        {/* Left: compact calendar + form */}
                        <div className="space-y-4">
                            {/* Compact calendar */}
                            <ScheduleCalendar
                                exams={exams}
                                studySchedule={studySchedule}
                                selectedDate={examDate}
                                onSelectDate={handleCalendarDateSelect}
                            />

                            {/* Add exam form */}
                            <Card className="border-[#E6E1F2] bg-white">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-base text-[#2A2540] flex items-center gap-2">
                                        <Plus size={16} className="text-[#7A6CDB]" />
                                        Нов изпит
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="space-y-1.5">
                                        <Label>Предмет</Label>
                                        <Input value={subject} onChange={e => setSubject(e.target.value)}
                                            placeholder="Напр. Математика" className="bg-white" />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1.5">
                                            <Label>Дата {examDate && <span className="text-[#7A6CDB] font-semibold">({examDate})</span>}</Label>
                                            <Input type="date" value={examDate} onChange={e => { setExamDate(e.target.value); setSelectedDate(e.target.value); }}
                                                className="bg-white" />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="flex items-center gap-1"><Clock size={12} />Час</Label>
                                            <Input type="time" value={examTime} onChange={e => setExamTime(e.target.value)}
                                                className="bg-white" />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label>Трудност</Label>
                                        <div className="flex gap-2">
                                            {(['Easy','Medium','Hard'] as const).map(d => (
                                                <button key={d} onClick={() => setDifficulty(d)}
                                                    className={`flex-1 py-2 rounded-lg text-sm font-semibold border-2 transition-colors ${
                                                        difficulty === d ? 'bg-[#7A6CDB] text-white border-[#7A6CDB]' : 'bg-white text-[#6E6688] border-[#E6E1F2] hover:border-[#9D8DF1]'
                                                    }`}
                                                >{DIFF_BG[d]}</button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label className="flex items-center gap-1"><FileText size={12} />Бележки (по желание)</Label>
                                        <textarea
                                            value={description}
                                            onChange={e => setDescription(e.target.value)}
                                            placeholder="Конспект, теми за преговор..."
                                            rows={2}
                                            className="w-full px-3 py-2 border border-[#E6E1F2] rounded-lg text-sm text-[#2A2540] bg-white focus:outline-none focus:border-[#7A6CDB] resize-none"
                                        />
                                    </div>

                                    <Button size="sm" className="w-full gap-1.5"
                                        disabled={!subject.trim() || !examDate} onClick={addExam}>
                                        <Plus size={14} />Добави изпит
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Right: exam list — filtered by selected date */}
                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="text-sm font-semibold text-[#6E6688] uppercase tracking-wide">
                                    {selectedDate
                                        ? `Изпити на ${selectedDate}`
                                        : `Всички изпити (${exams.length})`}
                                </h2>
                                {selectedDate && (
                                    <button
                                        onClick={() => { setSelectedDate(''); setExamDate(''); }}
                                        className="text-xs text-[#7A6CDB] hover:underline"
                                    >
                                        Покажи всички
                                    </button>
                                )}
                            </div>
                            <div className="space-y-2">
                                <AnimatePresence>
                                    {(() => {
                                        const filtered = selectedDate
                                            ? exams.filter(e => e.date === selectedDate)
                                            : exams;
                                        return filtered.length === 0 ? (
                                            <p key="empty" className="text-sm text-[#6E6688] text-center py-8">
                                                {selectedDate ? `Няма изпити на ${selectedDate}.` : 'Все още няма изпити.'}
                                            </p>
                                        ) : filtered.map(exam => (
                                        <motion.div key={exam.id}
                                            initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}
                                        >
                                            <Card className="border-[#E6E1F2] bg-white">
                                                <CardContent className="py-3">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <p className="font-semibold text-[#2A2540] text-sm">{exam.subject}</p>
                                                                <Badge className={`${DIFF_COLOR[exam.difficulty]} border-0 text-xs`}>
                                                                    {DIFF_BG[exam.difficulty]}
                                                                </Badge>
                                                            </div>
                                                            <p className="text-xs text-[#6E6688] mt-0.5">
                                                                {exam.date}{exam.time ? ` в ${exam.time}` : ''} · {computeDaysAway(exam.date)} дни
                                                            </p>
                                                            {exam.description && (
                                                                <p className="text-xs text-[#6E6688] mt-1 line-clamp-2">{exam.description}</p>
                                                            )}
                                                        </div>
                                                        <Button variant="ghost" size="icon-sm"
                                                            onClick={() => removeExam(exam.id)}
                                                            className="text-[#EF4444] hover:bg-red-50 shrink-0">
                                                            <Trash2 size={14} />
                                                        </Button>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </motion.div>
                                        ));
                                    })()}
                                </AnimatePresence>
                            </div>
                        </div>
                    </motion.div>
                </TabsContent>

                {/* ── Учене tab ────────────────────────────────────────────── */}
                <TabsContent value="study">
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                        <Card className="border-[#E6E1F2] bg-white max-w-sm">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base text-[#2A2540]">Седмичен план за учене</CardTitle>
                                <p className="text-xs text-[#6E6688]">Колко часа планираш да учиш всеки ден?</p>
                            </CardHeader>
                            <CardContent className="space-y-3">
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
                                                style={{ width: `${Math.min(100, (studySchedule[key] / 8) * 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                                <Separator />
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-[#6E6688]">
                                        Общо: <strong className="text-[#2A2540]">{totalWeekHours} ч/седмица</strong>
                                    </span>
                                    <Button size="sm" variant={studySaved ? 'secondary' : 'default'}
                                        onClick={saveStudy} className="gap-1.5">
                                        <Save size={13} />
                                        {studySaved ? 'Запазено!' : 'Запази'}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
