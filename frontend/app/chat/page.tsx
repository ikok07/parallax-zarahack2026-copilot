'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { chatStream, ChatMessage } from '@/lib/api';
import { PredictResult, PredictInput } from '@/lib/types';
import { ALEX_INPUTS } from '@/lib/mockData';

interface Msg {
    role: 'user' | 'assistant';
    text: string;
}

const INITIAL_MESSAGES: Msg[] = [
    { role: 'user',      text: 'Защо стресът ми е толкова висок днес?' },
    { role: 'assistant', text: 'Стресът ти е висок заради три неща: спал си само 5.5 часа тази нощ, социалните мрежи са достигнали 4.2 часа — това е най-много за седмицата, и изпитът по Статистика е след само 3 дни! Опитай тази вечер да оставиш телефона от 22:00 и да учиш 90 минути утре сутринта.' },
];

export default function ChatPage() {
    const [messages, setMessages] = useState<Msg[]>(INITIAL_MESSAGES);
    const [input, setInput]       = useState('');
    const [streaming, setStreaming] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const [userId, setUserId]   = useState('demo-alex-chen');
    const [context, setContext] = useState<Partial<PredictResult> & Partial<PredictInput>>({});

    function loadContext() {
        const uid = localStorage.getItem('user_id') ?? 'demo-alex-chen';
        setUserId(uid);
        const today = new Date().toISOString().slice(0, 10);
        const cached = localStorage.getItem(`predict_cache_${today}`);
        const inputs = localStorage.getItem('user_inputs');
        const pred: Partial<PredictResult> = cached ? JSON.parse(cached) : {};
        const inp: Partial<PredictInput>   = inputs  ? JSON.parse(inputs)  : ALEX_INPUTS;
        setContext({ ...pred, ...inp });
    }

    useEffect(() => {
        loadContext();
        // Update context whenever new check-in data arrives
        window.addEventListener('parallax:checkin-done', loadContext);
        return () => window.removeEventListener('parallax:checkin-done', loadContext);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    async function send() {
        const text = input.trim();
        if (!text || streaming) return;
        setInput('');

        const history: ChatMessage[] = messages.map(m => ({ role: m.role, content: m.text }));
        setMessages(m => [...m, { role: 'user', text }]);
        setStreaming(true);

        // Add empty assistant slot that we'll fill token-by-token
        setMessages(m => [...m, { role: 'assistant', text: '' }]);

        try {
            for await (const token of chatStream(userId, text, history, context)) {
                setMessages(m => {
                    const last = m[m.length - 1];
                    if (last?.role === 'assistant') {
                        return [...m.slice(0, -1), { ...last, text: last.text + token }];
                    }
                    return m;
                });
            }
        } catch {
            setMessages(m => {
                const last = m[m.length - 1];
                if (last?.role === 'assistant' && last.text === '') {
                    return [...m.slice(0, -1), { role: 'assistant', text: 'Съжалявам, нещо се обърка. Провери дали бекендът работи.' }];
                }
                return m;
            });
        } finally {
            setStreaming(false);
        }
    }

    return (
        <div className="flex flex-col" style={{ height: 'calc(100dvh - 0px)' }}>
            {/* Header */}
            <div className="px-4 md:px-8 py-4 border-b border-[#E6E1F2] bg-white shrink-0">
                <div className="flex items-center gap-2">
                    <Bot size={20} className="text-[#7A6CDB]" />
                    <h1 className="text-xl font-bold text-[#2A2540]">AI Съветник</h1>
                </div>
                <p className="text-xs text-[#6E6688] mt-0.5 ml-7">Питай за данните си</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-4 bg-[#F6F4FB]">
                {messages.map((m, i) => (
                    <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {m.role === 'assistant' && (
                            <div className="w-7 h-7 rounded-full bg-[#7A6CDB] flex items-center justify-center mr-2 mt-1 shrink-0">
                                <Bot size={14} className="text-white" />
                            </div>
                        )}
                        <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                            m.role === 'user'
                                ? 'bg-[#6C5DD3] text-white rounded-br-sm'
                                : 'bg-white border border-[#E6E1F2] text-[#2A2540] rounded-bl-sm'
                        }`}>
                            {m.text}
                            {/* streaming cursor */}
                            {streaming && i === messages.length - 1 && m.role === 'assistant' && (
                                <span className="inline-block w-0.5 h-4 bg-[#7A6CDB] animate-pulse ml-0.5 align-middle" />
                            )}
                        </div>
                        {m.role === 'user' && (
                            <div className="w-7 h-7 rounded-full bg-[#E6E1F2] flex items-center justify-center ml-2 mt-1 shrink-0">
                                <User size={14} className="text-[#6E6688]" />
                            </div>
                        )}
                    </div>
                ))}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-[#E6E1F2] bg-white shrink-0">
                <div className="flex gap-2 max-w-3xl mx-auto">
                    <input
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
                        placeholder="Питай за сън, стрес, изпити…"
                        className="flex-1 px-4 py-2.5 rounded-xl border border-[#E6E1F2] text-sm text-[#2A2540] bg-[#F6F4FB] focus:outline-none focus:border-[#7A6CDB] transition-colors"
                    />
                    <Button
                        onClick={send}
                        disabled={!input.trim() || streaming}
                        className="gap-1.5"
                    >
                        <Send size={14} />
                        Изпрати
                    </Button>
                </div>
            </div>
        </div>
    );
}
