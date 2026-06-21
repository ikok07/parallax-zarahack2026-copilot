'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, MessageCircle, Calendar, TrendingUp, Info, RefreshCw, ClipboardList, X } from 'lucide-react';
import CheckinModal from './checkin-modal';

const NAV_ITEMS = [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Начало' },
    { href: '/chat',      icon: MessageCircle,   label: 'AI Чат' },
    { href: '/schedule',  icon: Calendar,        label: 'Изпити' },
    { href: '/history',   icon: TrendingUp,      label: 'История' },
];

function todayStr() { return new Date().toISOString().slice(0, 10); }

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname     = usePathname();
    const router       = useRouter();
    const isOnboarding = pathname?.startsWith('/onboarding');

    // Both start visible — the effect hides them only if appropriate.
    // This guarantees no flash of missing banners.
    const [isDemo, setIsDemo]               = useState(true);
    const [checkinOpen, setCheckinOpen]     = useState(false);
    const [checkinBanner, setCheckinBanner] = useState(true);

    useEffect(() => {
        const uid  = localStorage.getItem('user_id');
        const demo = !uid || uid === 'demo-alex-chen';
        setIsDemo(demo);

        // Demo: always clear so banner stays visible on every refresh
        if (demo) {
            localStorage.removeItem('checkin_today');
            // checkinBanner stays true
        } else {
            // Non-demo: hide banner only if they already checked in today
            const done = localStorage.getItem('checkin_today') === todayStr();
            if (done) setCheckinBanner(false);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Hide banner + modal after successful checkin
    useEffect(() => {
        function onDone() {
            setCheckinBanner(false);
            setCheckinOpen(false);
        }
        window.addEventListener('parallax:checkin-done', onDone);
        return () => window.removeEventListener('parallax:checkin-done', onDone);
    }, []);

    function clearDemo() {
        ['user_id', 'user_name', 'onboarding_done', 'checkin_today'].forEach(k => localStorage.removeItem(k));
        Object.keys(localStorage)
            .filter(k => k.startsWith('predict_cache_') || k.startsWith('factor_notes_'))
            .forEach(k => localStorage.removeItem(k));
        router.push('/onboarding/profile');
    }

    return (
        <div className="flex flex-col flex-1 min-h-0">
            {/* Demo banner */}
            {!isOnboarding && isDemo && (
                <div className="flex items-center justify-between px-4 py-2 text-sm bg-[#FEF3C7] border-b border-[#FDE68A] text-[#92400E] shrink-0 z-10">
                    <span className="flex items-center gap-1.5 text-xs">
                        <Info size={13} />
                        Демо режим — данни на <strong>Иван Иванов</strong>
                    </span>
                    <button
                        onClick={clearDemo}
                        className="flex items-center gap-1 text-[#7A6CDB] font-semibold hover:underline whitespace-nowrap ml-4 text-xs"
                    >
                        <RefreshCw size={11} />
                        Опитай регистрацията →
                    </button>
                </div>
            )}

            {/* Check-in banner */}
            {!isOnboarding && checkinBanner && (
                <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#7A6CDB] to-[#6C5DD3] text-white shrink-0 z-10">
                    <div className="flex items-center gap-2 text-sm">
                        <ClipboardList size={15} className="shrink-0" />
                        <span className="font-medium">Как мина денят ти?</span>
                        <span className="opacity-80 text-xs hidden sm:inline">— попълни дневния отчет, само 2 въпроса.</span>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                        <button
                            onClick={() => setCheckinOpen(true)}
                            className="px-3 py-1 rounded-lg bg-white text-[#7A6CDB] text-xs font-bold hover:bg-white/90 transition-colors whitespace-nowrap"
                        >
                            Попълни →
                        </button>
                        <button
                            onClick={() => setCheckinBanner(false)}
                            className="p-1 rounded-lg hover:bg-white/20 transition-colors opacity-70"
                            aria-label="Затвори"
                        >
                            <X size={14} />
                        </button>
                    </div>
                </div>
            )}

            {/* Main layout */}
            {isOnboarding ? (
                <main className="flex-1 overflow-y-auto bg-[#F6F4FB]">{children}</main>
            ) : (
                <div className="flex flex-1 min-h-0 overflow-hidden">
                    {/* Sidebar */}
                    <aside className="hidden md:flex flex-col w-56 shrink-0 bg-white border-r border-[#E6E1F2] py-6 px-4 gap-1 overflow-y-auto">
                        <div className="text-xl font-bold text-[#7A6CDB] mb-6 px-2 tracking-tight">Parallax</div>
                        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
                            const active = pathname === href || (href !== '/dashboard' && pathname?.startsWith(href));
                            return (
                                <Link key={href} href={href}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                                        active
                                            ? 'text-[#7A6CDB] bg-[#F6F4FB] font-semibold'
                                            : 'text-[#6E6688] hover:bg-[#F6F4FB] hover:text-[#2A2540]'
                                    }`}
                                >
                                    <Icon size={16} /><span>{label}</span>
                                </Link>
                            );
                        })}
                        <div className="mt-auto pt-4 border-t border-[#E6E1F2]">
                            <button
                                onClick={clearDemo}
                                className="flex items-center gap-2 px-3 py-2 w-full rounded-lg text-xs text-[#6E6688] hover:bg-[#F6F4FB] hover:text-[#7A6CDB] transition-colors"
                            >
                                <RefreshCw size={13} />
                                Опитай регистрацията
                            </button>
                        </div>
                    </aside>

                    <main className="flex-1 min-w-0 bg-[#F6F4FB] overflow-y-auto pb-16 md:pb-0">
                        {children}
                    </main>

                    {/* Mobile bottom nav */}
                    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E6E1F2] flex">
                        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
                            const active = pathname === href || (href !== '/dashboard' && pathname?.startsWith(href));
                            return (
                                <Link key={href} href={href}
                                    className={`flex-1 flex flex-col items-center justify-center py-2 text-[10px] gap-0.5 transition-colors ${
                                        active ? 'text-[#7A6CDB] font-semibold' : 'text-[#6E6688]'
                                    }`}
                                >
                                    <Icon size={18} /><span>{label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>
            )}

            {checkinOpen && (
                <CheckinModal
                    onClose={() => setCheckinOpen(false)}
                    onSuccess={() => { setCheckinOpen(false); setCheckinBanner(false); }}
                />
            )}
        </div>
    );
}
