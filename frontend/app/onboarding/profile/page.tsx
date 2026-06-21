'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
    Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select';

const STUDENT_TYPES = [
    { value: 'college',        label: '🎓 Университет' },
    { value: 'school',         label: '🏫 Училище' },
    { value: 'working_student',label: '💼 Работещ студент' },
];
const YEARS = [
    { value: 'Freshman',  label: 'Първа година' },
    { value: 'Sophomore', label: 'Втора година' },
    { value: 'Junior',    label: 'Трета година' },
    { value: 'Senior',    label: 'Четвърта година' },
    { value: 'Graduate',  label: 'Магистратура' },
];
const USE_CASES = [
    { value: 'Debugging/Troubleshooting', label: 'Отстраняване на грешки' },
    { value: 'Direct_Answer_Generation',  label: 'Директни отговори' },
    { value: 'Summarizing_Reading',       label: 'Обобщаване на текст' },
    { value: 'Ideation',                  label: 'Генериране на идеи' },
    { value: 'Copywriting/Drafting',      label: 'Писане на текст' },
];

function StepBar({ step }: { step: number }) {
    return (
        <div className="flex items-center gap-2 mb-8">
            {[1, 2, 3].map(i => (
                <div key={i} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? 'bg-[#7A6CDB]' : 'bg-[#E6E1F2]'}`} />
            ))}
        </div>
    );
}

export default function OnboardingProfilePage() {
    const router = useRouter();
    const [name, setName]       = useState('');
    const [type, setType]       = useState('college');
    const [major, setMajor]     = useState('');
    const [year, setYear]       = useState('Junior');
    const [gender, setGender]   = useState('Male');
    const [dep, setDep]         = useState(5);
    const [useCase, setUseCase] = useState('Debugging/Troubleshooting');

    function next() {
        localStorage.setItem('onboarding_profile', JSON.stringify({
            name, student_type: type, major, year, gender,
            ai_dependency: dep, primary_use_case: useCase,
        }));
        router.push('/onboarding/import');
    }

    return (
        <div className="min-h-screen bg-[#F6F4FB] flex items-start justify-center p-4 md:p-8">
            <div className="w-full max-w-lg">
                <StepBar step={1} />
                <p className="text-xs text-[#6E6688] mb-1">Стъпка 1 от 3</p>
                <h1 className="text-2xl font-bold text-[#2A2540] mb-6">Разкажи ни за себе си</h1>

                <div className="space-y-5">
                    {/* Name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="name">Как се казваш?</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Иван Иванов"
                            className="bg-white"
                        />
                    </div>

                    {/* Student type */}
                    <div className="space-y-2">
                        <Label>Какъв студент си?</Label>
                        <div className="grid grid-cols-3 gap-2">
                            {STUDENT_TYPES.map(({ value, label }) => (
                                <button
                                    key={value}
                                    onClick={() => setType(value)}
                                    className={`py-3 px-2 rounded-xl border-2 text-xs font-semibold text-center transition-colors ${
                                        type === value
                                            ? 'bg-[#F0EEFA] border-[#7A6CDB] text-[#7A6CDB]'
                                            : 'bg-white border-[#E6E1F2] text-[#6E6688] hover:border-[#9D8DF1]'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Major */}
                    <div className="space-y-1.5">
                        <Label htmlFor="major">Специалност</Label>
                        <Input
                            id="major"
                            value={major}
                            onChange={e => setMajor(e.target.value)}
                            placeholder="Компютърни науки"
                            className="bg-white"
                        />
                    </div>

                    {/* Year + Gender */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label>Година</Label>
                            <Select value={year} onValueChange={v => v && setYear(v)}>
                                <SelectTrigger className="w-full bg-white">
                                    <SelectValue>
                                        {YEARS.find(y => y.value === year)?.label ?? year}
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    {YEARS.map(y => (
                                        <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Пол</Label>
                            <div className="flex gap-2 h-8">
                                {['Male','Female'].map((g, i) => (
                                    <button
                                        key={g}
                                        onClick={() => setGender(g)}
                                        className={`flex-1 rounded-lg border-2 text-sm font-semibold transition-colors ${
                                            gender === g
                                                ? 'bg-[#7A6CDB] text-white border-[#7A6CDB]'
                                                : 'bg-white text-[#6E6688] border-[#E6E1F2] hover:border-[#9D8DF1]'
                                        }`}
                                    >
                                        {i === 0 ? 'Мъж' : 'Жена'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* AI dependency slider */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label>Колко зависиш от AI?</Label>
                            <span className="text-sm font-bold text-[#7A6CDB]">{dep}/10</span>
                        </div>
                        <Slider
                            min={1} max={10} step={1}
                            value={[dep]}
                            onValueChange={vals => setDep(Array.isArray(vals) ? vals[0] : vals)}
                        />
                        <div className="flex justify-between text-xs text-[#6E6688]">
                            <span>Рядко</span><span>Много</span>
                        </div>
                    </div>

                    {/* Use case */}
                    <div className="space-y-1.5">
                        <Label>Как използваш AI?</Label>
                        <Select value={useCase} onValueChange={v => v && setUseCase(v)}>
                            <SelectTrigger className="w-full bg-white">
                                <SelectValue>
                                    {USE_CASES.find(u => u.value === useCase)?.label ?? useCase}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {USE_CASES.map(u => (
                                    <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <Button
                        size="lg"
                        className="w-full gap-2"
                        disabled={!name.trim()}
                        onClick={next}
                    >
                        Напред
                        <ArrowRight size={15} />
                    </Button>
                </div>
            </div>
        </div>
    );
}


