'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    AreaChart, Area, BarChart, Bar, ComposedChart, Line,
    XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid,
} from 'recharts';
import { TrendingUp, TrendingDown, Moon, Smartphone, Brain, Cpu } from 'lucide-react';
import { getHistory, HistoryEntry } from '@/lib/historyStorage';

export default function HistoryPage() {
    const [days, setDays] = useState(30);
    const [rawData, setRawData] = useState<HistoryEntry[]>([]);
    const daysRef = useRef(days);

    function load(d: number) { setRawData(getHistory(d)); }

    // Keep ref in sync so the event listener always uses current days
    useEffect(() => { daysRef.current = days; }, [days]);

    // Load on mount and after check-in (uses ref to get current days value)
    useEffect(() => {
        load(daysRef.current);
        function onCheckin() { load(daysRef.current); }
        window.addEventListener('parallax:checkin-done', onCheckin);
        return () => window.removeEventListener('parallax:checkin-done', onCheckin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Reload when tab changes
    useEffect(() => { load(days); }, [days]);

    const data = useMemo(() => rawData, [rawData]);

    // How many ticks to show on X axis
    const xInterval = days === 7 ? 0 : days === 14 ? 1 : 3;

    const avg = (key: keyof HistoryEntry) => {
        const values = data.map(r => r[key] as number | null).filter((v): v is number => v !== null);
        return values.length ? +(values.reduce((s, v) => s + v, 0) / values.length).toFixed(1) : 0;
    };

    const stressRate = data.length
        ? Math.round((data.filter(r => (r.stressProbability ?? 0) > 0.5).length / data.length) * 100) : 0;

    const pulseAvg  = avg('pulseScore');
    const sleepAvg  = avg('sleepHours');
    const socialAvg = avg('socialMediaHours');

    const stats = [
        {
            label: 'Среден резултат', value: `${pulseAvg}`, unit: '/ 10',
            icon: pulseAvg >= 7 ? TrendingUp : TrendingDown,
            color: pulseAvg >= 7 ? 'text-green-500' : 'text-red-500',
        },
        {
            label: 'Среден сън', value: `${sleepAvg}`, unit: 'ч',
            icon: sleepAvg >= 7 ? TrendingUp : TrendingDown,
            color: sleepAvg >= 7 ? 'text-green-500' : 'text-amber-500',
        },
        {
            label: 'Соц. мрежи', value: `${socialAvg}`, unit: 'ч/ден',
            icon: socialAvg <= 2 ? TrendingUp : TrendingDown,
            color: socialAvg <= 2 ? 'text-green-500' : 'text-red-500',
        },
        {
            label: 'Стресови дни', value: `${stressRate}`, unit: '%',
            icon: stressRate <= 30 ? TrendingUp : TrendingDown,
            color: stressRate <= 30 ? 'text-green-500' : 'text-red-500',
        },
    ];

    const tooltip = { contentStyle: { border: '1px solid #E6E1F2', borderRadius: 8, fontSize: 12 } };

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto">
            <h1 className="text-2xl font-bold text-[#2A2540] mb-6">История</h1>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                {stats.map(({ label, value, unit, icon: Icon, color }) => (
                    <Card key={label} className="border-[#E6E1F2] bg-white">
                        <CardContent className="pt-4 pb-4">
                            <div className="flex items-center justify-between mb-1">
                                <p className="text-xs text-[#6E6688]">{label}</p>
                                <Icon size={14} className={color} />
                            </div>
                            <p className="text-2xl font-bold text-[#2A2540]">
                                {value}<span className="text-sm font-normal text-[#6E6688] ml-1">{unit}</span>
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Tabs value={String(days)} onValueChange={v => setDays(+v)}>
                <TabsList className="mb-6">
                    <TabsTrigger value="7">7 дни</TabsTrigger>
                    <TabsTrigger value="14">14 дни</TabsTrigger>
                    <TabsTrigger value="30">30 дни</TabsTrigger>
                </TabsList>

                {['7','14','30'].map(d => (
                    <TabsContent key={d} value={d} className="space-y-4">
                        {/* Pulse Score */}
                        <Card className="border-[#E6E1F2] bg-white">
                            <CardHeader className="pb-1">
                                <CardTitle className="text-sm text-[#2A2540] flex items-center gap-1.5">
                                    <Brain size={14} className="text-[#7A6CDB]" />
                                    Дневен резултат
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={220}>
                                    <AreaChart data={data}>
                                        <defs>
                                            <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#7A6CDB" stopOpacity={0.25} />
                                                <stop offset="95%" stopColor="#7A6CDB" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#F0EEFA" />
                                        <XAxis dataKey="date" interval={xInterval} tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} />
                                        <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} width={24} />
                                        <Tooltip {...tooltip} formatter={(v) => [
                                           v != null ? `${Number(v).toFixed(1)}/10` : '—',
                                           'Резултат',
                                        ]} />
                                        <ReferenceLine y={7} stroke="#10B981" strokeDasharray="4 4" />
                                        <Area type="monotone" dataKey="pulseScore" stroke="#7A6CDB" strokeWidth={2.5} fill="url(#pg)" dot={false} activeDot={{ r: 4, fill: '#7A6CDB' }} connectNulls={false} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Sleep + Social */}
                        <Card className="border-[#E6E1F2] bg-white">
                            <CardHeader className="pb-1">
                                <CardTitle className="text-sm text-[#2A2540] flex items-center gap-1.5">
                                    <Moon size={14} className="text-[#38BDF8]" />
                                    Сън и социални мрежи
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={220}>
                                    <ComposedChart data={data}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#F0EEFA" />
                                        <XAxis dataKey="date" interval={xInterval} tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} width={24} />
                                        <Tooltip {...tooltip} formatter={(v, name) => [
                                           v != null ? `${Number(v).toFixed(1)} ч` : '—',
                                           name === 'sleepHours' ? 'Сън' : 'Соц. мрежи',
                                        ]} />
                                        <ReferenceLine y={7} stroke="#38BDF8" strokeDasharray="3 3" />
                                        <Bar dataKey="sleepHours" fill="#38BDF8" fillOpacity={0.8} radius={[2,2,0,0]} />
                                        <Line type="monotone" dataKey="socialMediaHours" stroke="#F59E0B" strokeWidth={2} dot={false} connectNulls={false} />
                                    </ComposedChart>
                                </ResponsiveContainer>
                                <div className="flex gap-4 mt-2 justify-center">
                                    <span className="flex items-center gap-1 text-xs text-[#6E6688]"><span className="w-3 h-3 rounded-sm bg-[#38BDF8] inline-block" />Сън</span>
                                    <span className="flex items-center gap-1 text-xs text-[#6E6688]"><span className="w-3 h-1.5 bg-[#F59E0B] inline-block rounded" />Соц. мрежи</span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Stress + AI */}
                        <Card className="border-[#E6E1F2] bg-white">
                            <CardHeader className="pb-1">
                                <CardTitle className="text-sm text-[#2A2540] flex items-center gap-1.5">
                                    <Cpu size={14} className="text-[#9D8DF1]" />
                                    Стрес и AI използване
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={220}>
                                    <ComposedChart data={data}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#F0EEFA" />
                                        <XAxis dataKey="date" interval={xInterval} tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} />
                                        <YAxis yAxisId="l" tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} width={28} tickFormatter={v => `${Math.round(v*100)}%`} domain={[0,1]} />
                                        <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: '#6E6688' }} axisLine={false} tickLine={false} width={24} />
                                        <Tooltip {...tooltip} formatter={(v, name) => {
                                           if (v == null) return ['—', name === 'stressProbability' ? 'Стрес' : 'AI ч'];
                                           const label = name === 'stressProbability'
                                               ? `${(Number(v) * 100).toFixed(0)}%`
                                               : `${Number(v).toFixed(1)} ч`;
                                           return [label, name === 'stressProbability' ? 'Стрес' : 'AI ч'];
                                        }} />
                                        <ReferenceLine yAxisId="l" y={0.5} stroke="#EF4444" strokeDasharray="3 3" />
                                        <Area yAxisId="l" type="monotone" dataKey="stressProbability" stroke="#EF4444" fill="#FEE2E2" fillOpacity={0.5} strokeWidth={2} dot={false} connectNulls={false} />
                                        <Line yAxisId="r" type="monotone" dataKey="aiUsageHours" stroke="#9D8DF1" strokeWidth={2} dot={false} connectNulls={false} />
                                    </ComposedChart>
                                </ResponsiveContainer>
                                <div className="flex gap-4 mt-2 justify-center">
                                    <span className="flex items-center gap-1 text-xs text-[#6E6688]"><span className="w-3 h-1.5 bg-[#EF4444] inline-block rounded" />Стрес</span>
                                    <span className="flex items-center gap-1 text-xs text-[#6E6688]"><span className="w-3 h-1.5 bg-[#9D8DF1] inline-block rounded" />AI ч</span>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
}
