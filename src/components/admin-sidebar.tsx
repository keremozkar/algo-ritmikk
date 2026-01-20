'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LayoutDashboard, Building2, FileText, Settings, LogOut, BarChart3 } from 'lucide-react';

const navItems = [
    { href: '/admin/dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
    { href: '/admin/tenants', label: 'Şirketler', icon: Building2 },
    { href: '/admin/assessments', label: 'Testler', icon: FileText },
    { href: '/admin/reports', label: 'Raporlar', icon: BarChart3 },
    { href: '/admin/settings', label: 'Ayarlar', icon: Settings },
];

export function AdminSidebar() {
    const pathname = usePathname();

    return (
        <div className="flex h-full w-64 flex-col border-r bg-slate-900 text-white">
            <div className="flex h-16 items-center justify-center border-b border-slate-700">
                <h1 className="text-xl font-bold tracking-wider">EduCore Admin</h1>
            </div>

            <nav className="flex-1 space-y-1 p-4">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname.startsWith(item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                                isActive
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            )}
                        >
                            <Icon className="h-5 w-5" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="border-t border-slate-700 p-4">
                <button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
                    <LogOut className="h-5 w-5" />
                    Çıkış Yap
                </button>
            </div>
        </div>
    );
}
