'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Exam } from '@/lib/types';

const BG_MONTHS = [
    'Януари','Февруари','Март','Април','Май','Юни',
    'Юли','Август','Септември','Октомври','Ноември','Декември',
];
const BG_DAYS = ['Нд','Пн','Вт','Ср','Чт','Пт','Сб'];

const DOT_COLOR: Record<string, string> = {
    Easy:   'bg-green-500',
    Medium: 'bg-amber-500',
    Hard:   'bg-red-500',
};

interface Props {
    exams?: Exam[];
    selectedDate?: string;       // YYYY-MM-DD
    onSelect?: (date: string) => void;
    readOnly?: boolean;
    initialMonth?: Date;
}

export default function ExamCalendar({
    exams = [],
    selectedDate,
    onSelect,
    readOnly = false,
    initialMonth,
}: Props) {
    const now = initialMonth ?? new Date();
    const [viewYear, setViewYear]   = useState(now.getFullYear());
    const [viewMonth, setViewMonth] = useState(now.getMonth());

    const todayLocal = new Date();
    const todayStr = `${todayLocal.getFullYear()}-${String(todayLocal.getMonth() + 1).padStart(2, '0')}-${String(todayLocal.getDate()).padStart(2, '0')}`;

    // Build exam date → difficulties map
    const examMap: Record<string, string[]> = {};
    for (const exam of exams) {
        if (!examMap[exam.date]) examMap[exam.date] = [];
        examMap[exam.date].push(exam.difficulty);
    }

    // First day of view month
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Day of week for first day (0=Sun → shift to Mon-start)
    const startDow = (firstDay.getDay() + 6) % 7; // 0=Mon
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    // Cells: blanks + days
    const cells: (number | null)[] = [
        ...Array(startDow).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    // Pad to full weeks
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
        if (readOnly || !onSelect) return;
        const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        onSelect(ymd);
    }

    return (
        <div className="bg-white border border-[#E6E1F2] rounded-xl p-4 select-none">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <button
                    onClick={prevMonth}
                    className="p-1 rounded-lg hover:bg-[#F6F4FB] text-[#6E6688] transition-colors"
                    aria-label="Предишен месец"
                >
                    <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-semibold text-[#2A2540]">
                    {BG_MONTHS[viewMonth]} {viewYear}
                </span>
                <button
                    onClick={nextMonth}
                    className="p-1 rounded-lg hover:bg-[#F6F4FB] text-[#6E6688] transition-colors"
                    aria-label="Следващ месец"
                >
                    <ChevronRight size={16} />
                </button>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 mb-1">
                {BG_DAYS.map(d => (
                    <div key={d} className="text-center text-[10px] font-medium text-[#6E6688] py-1">
                        {d}
                    </div>
                ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-y-0.5">
                {cells.map((day, idx) => {
                    if (!day) return <div key={`blank-${idx}`} />;
                    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isToday    = dateStr === todayStr;
                    const isSelected = dateStr === selectedDate;
                    const dots       = examMap[dateStr] ?? [];

                    return (
                        <button
                            key={dateStr}
                            onClick={() => handleClick(day)}
                            disabled={readOnly}
                            className={`relative flex flex-col items-center justify-center h-9 w-full rounded-lg text-xs transition-colors
                                ${isSelected
                                    ? 'bg-[#7A6CDB] text-white font-semibold'
                                    : isToday
                                    ? 'ring-2 ring-[#7A6CDB] text-[#7A6CDB] font-semibold'
                                    : readOnly
                                    ? 'text-[#2A2540]'
                                    : 'text-[#2A2540] hover:bg-[#F6F4FB] cursor-pointer'
                                }`}
                        >
                            {day}
                            {dots.length > 0 && (
                                <div className="flex gap-0.5 mt-0.5">
                                    {dots.slice(0, 3).map((diff, i) => (
                                        <span
                                            key={i}
                                            className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : DOT_COLOR[diff]}`}
                                        />
                                    ))}
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Legend (only when exams exist) */}
            {exams.length > 0 && (
                <div className="flex gap-3 mt-3 pt-3 border-t border-[#E6E1F2]">
                    {[['Easy','Лесен','bg-green-500'],['Medium','Среден','bg-amber-500'],['Hard','Труден','bg-red-500']].map(([,label,cls]) => (
                        <div key={label} className="flex items-center gap-1 text-[10px] text-[#6E6688]">
                            <span className={`w-2 h-2 rounded-full ${cls}`} />
                            {label}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
