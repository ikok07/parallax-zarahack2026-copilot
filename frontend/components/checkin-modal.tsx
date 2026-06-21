'use client';

import { useState } from 'react';
import { X, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { predict, saveCheckin, savePrediction } from '@/lib/api';
import { ALEX_INPUTS } from '@/lib/mockData';
import { PredictInput } from '@/lib/types';
import { saveHistoryEntry } from '@/lib/historyStorage';

const MOOD_OPTIONS = [
    { value: 1, label: 'Много зле',  color: 'border-red-400 text-red-600',    active: 'bg-red-50 border-red-500 text-red-700' },
    { value: 2, label: 'Зле',        color: 'border-orange-300 text-orange-600', active: 'bg-orange-50 border-orange-500 text-orange-700' },
    { value: 3, label: 'Нормален',   color: 'border-[#E6E1F2] text-[#6E6688]', active: 'bg-[#F0EEFA] border-[#7A6CDB] text-[#7A6CDB]' },
    { value: 4, label: 'Добре',      color: 'border-green-300 text-green-600', active: 'bg-green-50 border-green-500 text-green-700' },
    { value: 5, label: 'Отлично',    color: 'border-emerald-300 text-emerald-600', active: 'bg-emerald-50 border-emerald-500 text-emerald-700' },
];

function todayStr() { return new Date().toISOString().slice(0, 10); }

interface Props {
    onClose: () => void;
    onSuccess: () => void;
}

export default function CheckinModal({ onClose, onSuccess }: Props) {
    const [aiHours, setAiHours] = useState(2);
    const [mood, setMood]       = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit() {
        if (mood === null) return;
        setLoading(true);

        const today = todayStr();
        const raw = typeof window !== 'undefined' ? localStorage.getItem('user_inputs') : null;
        const base: PredictInput = raw ? JSON.parse(raw) : ALEX_INPUTS;
        const inputs: PredictInput = {
            ...base,
            ai_usage_hours: aiHours,
            mood,
            attended_class: true,
            month: new Date().getMonth() + 1,
        };

        try {
            const result = await predict(inputs);
            localStorage.setItem(`predict_cache_${today}`, JSON.stringify(result));
            localStorage.setItem('user_inputs', JSON.stringify(inputs));
            localStorage.setItem('checkin_today', today);

            // Save to history so the History page reflects real data
            saveHistoryEntry({
                pulseScore:        result.daily_pulse_score,
                sleepHours:        inputs.sleep_hours,
                socialMediaHours:  inputs.social_media_hours,
                stressProbability: result.stress_probability,
                aiUsageHours:      inputs.ai_usage_hours,
            });

            const uid = localStorage.getItem('user_id');
            if (uid && uid !== 'demo-alex-chen') {
                await Promise.allSettled([
                    saveCheckin(uid, { date: today, ai_usage_hours: aiHours, mood, attended_class: true }),
                    savePrediction(uid, today, result),
                ]);
            }

            window.dispatchEvent(new CustomEvent('parallax:checkin-done'));
            onSuccess();
        } catch {
            onClose();
        } finally {
            setLoading(false);
        }
    }

    const todayLabel = new Date().toLocaleDateString('bg-BG', {
        weekday: 'long', day: 'numeric', month: 'long',
    });

    return (
        <AnimatePresence>
            {/* Backdrop */}
            <motion.div
                key="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Panel — bottom sheet on mobile, centered on desktop */}
            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4 pointer-events-none">
                <motion.div
                    key="panel"
                    initial={{ opacity: 0, y: 40, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 40, scale: 0.97 }}
                    transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                    className="pointer-events-auto w-full md:max-w-md bg-white rounded-t-2xl md:rounded-2xl shadow-2xl border border-[#E6E1F2] p-5 pb-8 md:pb-6"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h2 className="text-lg font-bold text-[#2A2540]">Как се чувстваш днес?</h2>
                            <p className="text-xs text-[#6E6688] capitalize mt-0.5">{todayLabel}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-lg hover:bg-[#F6F4FB] text-[#6E6688] transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-10 gap-3">
                            <Brain size={36} className="text-[#7A6CDB] animate-pulse" />
                            <p className="text-[#6E6688] text-sm">Анализирам...</p>
                        </div>
                    ) : (
                        <motion.div className="space-y-5"
                            initial="hidden" animate="visible"
                            variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
                        >
                            {/* Q1 — AI hours */}
                            <motion.div variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}>
                                <div className="flex justify-between items-center mb-3">
                                    <p className="text-sm font-semibold text-[#2A2540]">Часове с AI инструменти</p>
                                    <span className="text-sm font-bold text-[#7A6CDB]">{aiHours} ч</span>
                                </div>
                                <Slider
                                    min={0} max={10} step={0.5}
                                    value={[aiHours]}
                                    onValueChange={vals => setAiHours(Array.isArray(vals) ? vals[0] : vals)}
                                />
                                <div className="flex justify-between text-[10px] text-[#6E6688] mt-1">
                                    <span>Нищо</span><span>Много</span>
                                </div>
                            </motion.div>

                            {/* Q2 — Mood */}
                            <motion.div variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}>
                                <p className="text-sm font-semibold text-[#2A2540] mb-3">Настроение</p>
                                <div className="flex gap-2">
                                    {MOOD_OPTIONS.map(({ value, label, color, active }) => (
                                        <button
                                            key={value}
                                            onClick={() => setMood(value)}
                                            className={`flex-1 flex flex-col items-center py-3 rounded-xl border-2 transition-all ${
                                                mood === value ? active : `bg-white ${color} hover:opacity-80`
                                            }`}
                                        >
                                            <span className="text-xl font-bold leading-none">{value}</span>
                                            <span className="text-[9px] font-medium mt-1 leading-tight text-center">{label}</span>
                                        </button>
                                    ))}
                                </div>
                            </motion.div>

                            <motion.div variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}>
                                <Button
                                    size="lg"
                                    className="w-full"
                                    disabled={mood === null}
                                    onClick={handleSubmit}
                                >
                                    Изпрати и виж резултата →
                                </Button>
                            </motion.div>
                        </motion.div>
                    )}
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
