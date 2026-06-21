'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress, ProgressTrack, ProgressIndicator } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { mockImport } from '@/lib/api';
import { MockImportSummary } from '@/lib/types';

function StepBar({ step }: { step: number }) {
    return (
        <div className="flex items-center gap-2 mb-8">
            {[1, 2, 3].map(i => (
                <div key={i} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? 'bg-[#7A6CDB]' : 'bg-[#E6E1F2]'}`} />
            ))}
        </div>
    );
}

export default function OnboardingImportPage() {
    const router = useRouter();
    const [progress, setProgress]   = useState(0);
    const [importing, setImporting] = useState(false);
    const [summary, setSummary]     = useState<MockImportSummary | null>(null);

    async function simulate() {
        setImporting(true);
        setProgress(0);
        const interval = setInterval(() => setProgress(p => Math.min(p + 5, 95)), 100);
        try {
            const tempId = `temp-${Math.random().toString(36).slice(2)}`;
            const data = await mockImport(tempId);
            clearInterval(interval);
            setProgress(100);
            setSummary(data.summary);
            localStorage.setItem('health_summary', JSON.stringify(data.summary));
        } catch {
            clearInterval(interval);
            setProgress(0);
            setImporting(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#F6F4FB] flex items-start justify-center p-4 md:p-8">
            <div className="w-full max-w-lg">
                <StepBar step={2} />
                <p className="text-xs text-[#6E6688] mb-1">Стъпка 2 от 3</p>
                <h1 className="text-2xl font-bold text-[#2A2540] mb-2">Импортирай здравни данни</h1>
                <p className="text-[#6E6688] text-sm mb-6">
                    Ще симулираме 30 дни здравни данни, за да персонализираме препоръките ти.
                </p>

                <Card className="border-[#E6E1F2] bg-white mb-6 text-center">
                    <CardContent className="pt-6 pb-6">
                        <div className="text-5xl mb-3">📱</div>
                        <p className="font-semibold text-[#2A2540] mb-1">Apple Health / Носимо устройство</p>
                        <p className="text-xs text-[#6E6688] mb-5">Сън · Активност · Екранно време · Социални мрежи</p>

                        {!summary && (
                            <Button onClick={simulate} disabled={importing} className="gap-2">
                                <Download size={15} />
                                {importing ? 'Импортирам…' : 'Симулирай импорт'}
                            </Button>
                        )}

                        {importing && progress < 100 && (
                            <div className="mt-5 px-4">
                                <Progress value={progress}>
                                    <ProgressTrack className="h-2 bg-[#F0EEFA]">
                                        <ProgressIndicator className="bg-[#7A6CDB]" />
                                    </ProgressTrack>
                                </Progress>
                                <p className="text-xs text-[#6E6688] mt-1.5">{progress}%</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {summary && (
                    <Card className="border-green-200 bg-green-50 mb-6">
                        <CardContent className="pt-4 pb-4 space-y-2">
                            <p className="font-semibold text-green-800">✅ 30 дни здравни данни импортирани</p>
                            <Separator className="bg-green-200" />
                            <p className="text-sm text-green-700">😴 Среден сън: <strong>{summary.sleep_avg} ч/нощ</strong></p>
                            <p className="text-sm text-green-700">📱 Социални мрежи: <strong>{summary.social_media_avg} ч/ден</strong></p>
                            <p className="text-sm text-green-700">🏃 Активност: <strong>{summary.activity_avg_min} мин/ден</strong></p>
                            <p className="text-sm text-green-700">📺 Екранно време: <strong>{summary.screen_time_avg} ч/ден</strong></p>
                        </CardContent>
                    </Card>
                )}

                <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 gap-1.5" onClick={() => router.push('/onboarding/profile')}>
                        <ArrowLeft size={14} />
                        Назад
                    </Button>
                    <Button className="flex-1 gap-1.5" onClick={() => router.push('/onboarding/schedule')}>
                        Напред
                        <ArrowRight size={14} />
                    </Button>
                </div>
            </div>
        </div>
    );
}


