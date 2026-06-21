'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Exam, StudySchedule } from '@/lib/types';

const BG_MONTHS = [
    'Януари','Февруари','Март','Април','Май','Юни',
    'Юли','Август','Септември','Октомври','Ноември','Декември',
];
const BG_DAYS_HEADER = ['Пн','Вт','Ср','Чт','Пт','Сб','Нд'];
// Map JS day (0=Sun) to study schedule key index (0=Mon)
const WEEKDAY_TO_KEY: (keyof StudySchedule)[] = ['sun','mon','tue','wed','thu','fri','sat'];

const DIFF_COLOR: Record<string, string> = {
    Easy:   'bg-green-100 text-green-700',
    Medium: 'bg-amber-100 text-amber-700',
    Hard:   'bg-red-100 text-red-700',
};

interface Props {
    exams?: Exam[];
    studySchedule?: StudySchedule;
    selectedDate?: string;
    onSelectDate?: (date: string) => void;
    readOnly?: boolean;
    initialMonth?: Date;
}

export default function ScheduleCalendar({
    exams = [],
    studySchedule,
    selectedDate,
    onSelectDate,
    readOnly = false,
    initialMonth,
}: Props) {
    const now = initialMonth ?? new Date();
    const [viewYear,  setViewYear]  = useState(now.getFullYear());
    const [viewMonth, setViewMonth] = useState(now.getMonth());

    const todayLocal = new Date();
    const todayStr = `${todayLocal.getFullYear()}-${String(todayLocal.getMonth() + 1).padStart(2, '0')}-${String(todayLocal.getDate()).padStart(2, '0')}`;

    // Build exam map: date → Exam[]
    const examMap: Record<string, Exam[]> = {};
    for (const exam of exams) {
        if (!examMap[exam.date]) examMap[exam.date] = [];
        examMap[exam.date].push(exam);
    }

    // Calendar grid
    const firstDow  = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // 0=Mon
    const daysInMon = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [
        ...Array(firstDow).fill(null),
        ...Array.from({ length: daysInMon }, (_, i) => i + 1),
    ];
    while (cells.length % 7 !== 0) cells.push(null);

    function prevMonth() {
        if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
        else setViewMonth(m => m - 1);
    }
    function nextMonth() {
        if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
        else setViewMonth(m => m + 1);
    }

    function handleClick(day: number) {
        if (readOnly || !onSelectDate) return;
        const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        onSelectDate(ymd);
    }

    function studyHoursForDay(day: number): number {
        if (!studySchedule) return 0;
        const dow = new Date(viewYear, viewMonth, day).getDay(); // 0=Sun
        const key = WEEKDAY_TO_KEY[dow];
        return studySchedule[key] ?? 0;
    }

    return (
        <div className="bg-white border border-[#E6E1F2] rounded-xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6E1F2]">
                <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-[#F6F4FB] text-[#6E6688] transition-colors">
                    <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-semibold text-[#2A2540]">
                    {BG_MONTHS[viewMonth]} {viewYear}
                </span>
                <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-[#F6F4FB] text-[#6E6688] transition-colors">
                    <ChevronRight size={16} />
                </button>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-[#E6E1F2]">
                {BG_DAYS_HEADER.map(d => (
                    <div key={d} className="text-center text-[10px] font-semibold text-[#6E6688] py-2 uppercase tracking-wide">
                        {d}
                    </div>
                ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 divide-x divide-y divide-[#E6E1F2]">
                {cells.map((day, idx) => {
                    if (!day) return (
                        <div key={`b-${idx}`} className="h-24 bg-[#FAFAF9]" />
                    );

                    const dateStr  = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isToday  = dateStr === todayStr;
                    const isSel    = dateStr === selectedDate;
                    const dayExams = examMap[dateStr] ?? [];
                    const studyH   = studyHoursForDay(day);

                    return (
                        <motion.button
                            key={dateStr}
                            whileHover={readOnly ? undefined : { backgroundColor: '#F6F4FB' }}
                            onClick={() => handleClick(day)}
                            disabled={readOnly}
                            className={`h-24 p-1.5 text-left flex flex-col relative transition-colors ${
                                isSel ? 'bg-[#F0EEFA]' : 'bg-white'
                            } ${!readOnly ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                            {/* Day number */}
                            <span className={`text-xs font-semibold w-5 h-5 flex items-center justify-center rounded-full mb-1 ${
                                isToday ? 'bg-[#7A6CDB] text-white' : isSel ? 'text-[#7A6CDB]' : 'text-[#6E6688]'
                            }`}>
                                {day}
                            </span>

                            {/* Exam chips */}
                            <div className="flex flex-col gap-0.5 flex-1 min-h-0 overflow-hidden">
                                {dayExams.slice(0, 2).map(exam => (
                                    <span key={exam.id}
                                        className={`text-[10px] px-1.5 py-0.5 rounded font-medium truncate leading-tight ${DIFF_COLOR[exam.difficulty]}`}
                                    >
                                        {exam.subject}
                                    </span>
                                ))}
                                {dayExams.length > 2 && (
                                    <span className="text-[9px] text-[#6E6688] px-1">+{dayExams.length - 2}</span>
                                )}
                            </div>

                            {/* Study hours indicator */}
                            {studyH > 0 && (
                                <span className="text-[9px] bg-[#F0EEFA] text-[#7A6CDB] px-1 py-0.5 rounded font-medium self-start">
                                    {studyH}ч
                                </span>
                            )}
                        </motion.button>
                    );
                })}
            </div>

            {/* Legend */}
            {(exams.length > 0 || studySchedule) && (
                <div className="flex gap-4 px-4 py-2.5 border-t border-[#E6E1F2] bg-[#FAFAF9]">
                    {[['Easy','Лесен','bg-green-100 text-green-700'],['Medium','Среден','bg-amber-100 text-amber-700'],['Hard','Труден','bg-red-100 text-red-700']].map(([,label,cls]) => (
                        <span key={label} className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${cls}`}>{label}</span>
                    ))}
                    {studySchedule && (
                        <span className="text-[10px] bg-[#F0EEFA] text-[#7A6CDB] px-1.5 py-0.5 rounded font-medium ml-auto">Учене</span>
                    )}
                </div>
            )}
        </div>
    );
}
