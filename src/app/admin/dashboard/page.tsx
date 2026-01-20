import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, FileCheck, CheckCircle2, TrendingUp, ArrowRight, Link as LinkIcon, ExternalLink, Copy } from 'lucide-react';
import { getDashboardStats } from '@/lib/actions/report';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import { getCurrentUser, isUserGlobalAdmin } from '@/lib/auth-utils';
import prisma from '@/lib/prisma';
import { DashboardClient } from '@/features/admin/dashboard/dashboard-client';

export default async function AdminDashboardPage() {
    const user = await getCurrentUser();
    const isGlobal = isUserGlobalAdmin(user!);
    const stats = await getDashboardStats();

    let tenantCode = null;
    let tenantName = null;

    if (!isGlobal && user?.tenantId) {
        const tenant = await prisma.tenant.findUnique({
            where: { id: user.tenantId },
            select: { code: true, name: true }
        });
        tenantCode = tenant?.code;
        tenantName = tenant?.name;
    }

    // Checking strictly for null to avoid rendering issues if stats failed
    if (!stats) return <div>Yükleniyor...</div>;

    return (
        <div className="space-y-8 subtle-grid min-h-screen -m-6 p-6">
            <div className="flex flex-col gap-1">
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    Hoş Geldiniz, <span className="text-blue-600">{user?.name}</span>
                </h2>
                <p className="text-slate-500 font-medium italic">
                    {isGlobal ? 'Sistem genel durumu ve son aktiviteler.' : `${tenantName || 'Şirketiniz'} için genel bakış.`}
                </p>
            </div>

            {/* Portal Link Card for Tenant Admins */}
            {!isGlobal && tenantCode && (
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white shadow-xl shadow-blue-200">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-md">
                                <LinkIcon className="w-8 h-8 text-white" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white">Katılımcı Portalı</h3>
                                <p className="text-blue-100 font-medium opacity-90">
                                    Adaylarınızı bu linke yönlendirerek sınavlarına başlamalarını sağlayabilirsiniz.
                                </p>
                            </div>
                        </div>
                        <DashboardClient
                            portalUrl={`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/portal/${tenantCode}`}
                        />
                    </div>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-4">
                {isGlobal && (
                    <Card className="premium-card overflow-hidden group">
                        <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                            <Building2 size={80} />
                        </div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Aktif Şirket</CardTitle>
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Building2 className="h-4 w-4 text-blue-600" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-slate-900">{stats.tenantCount}</div>
                            <p className="text-xs text-slate-400 mt-1 flex items-center">
                                <TrendingUp className="h-3 w-3 mr-1 text-green-500" /> Platform geneli
                            </p>
                        </CardContent>
                    </Card>
                )}

                <Card className="premium-card overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                        <FileCheck size={80} />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                            {isGlobal ? 'Test Tanımı' : 'Tanımlı Testler'}
                        </CardTitle>
                        <div className="p-2 bg-purple-100 rounded-lg">
                            <FileCheck className="h-4 w-4 text-purple-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{stats.assessmentCount}</div>
                        <p className="text-xs text-slate-400 mt-1">
                            {isGlobal ? 'Sistemdeki toplam envanter' : 'Kullanılabilir envanter sayısı'}
                        </p>
                    </CardContent>
                </Card>

                <Card className="premium-card overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                        <Users size={80} />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Toplam Oturum</CardTitle>
                        <div className="p-2 bg-amber-100 rounded-lg">
                            <Users className="h-4 w-4 text-amber-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{stats.sessionCount}</div>
                        <p className="text-xs text-slate-400 mt-1">Bugüne kadar başlatılan</p>
                    </CardContent>
                </Card>

                <Card className="premium-card overflow-hidden group border-green-200">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                        <CheckCircle2 size={80} />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Tamamlanan</CardTitle>
                        <div className="p-2 bg-green-100 rounded-lg">
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-green-700">{stats.completedSessionCount}</div>
                        <p className="text-xs text-green-600/70 mt-1">Başarıyla sonuçlandırılan</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 premium-card">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-blue-600" />
                            Son Aktiviteler
                        </CardTitle>
                        <Button variant="ghost" size="sm" asChild className="text-blue-600">
                            <Link href="/admin/reports">Tümünü Gör <ArrowRight className="ml-2 h-4 w-4" /></Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {stats.recentSessions.length === 0 ? (
                                <div className="py-12 text-center text-slate-400">
                                    <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                    <p>Henüz bir aktivite gerçekleşmedi.</p>
                                </div>
                            ) : (
                                stats.recentSessions.map((s: any) => (
                                    <div key={s.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50/50 hover:bg-slate-100/80 transition-all group">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-700 text-sm shadow-inner group-hover:scale-110 transition-transform">
                                                {s.userName.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-900">{s.userName}</div>
                                                <div className="text-xs text-slate-500 font-medium">
                                                    {s.tenantName} - <span className="text-blue-600 italic">{s.assessmentTitle}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <Badge variant={s.status === 'COMPLETED' ? 'default' : 'outline'} className={s.status === 'COMPLETED' ? 'bg-green-100 text-green-700 hover:bg-green-100' : ''}>
                                                {s.status === 'COMPLETED' ? 'Tamamlandı' : 'Devam Ediyor'}
                                            </Badge>
                                            <span className="text-[10px] font-mono text-slate-400">
                                                {formatDistanceToNow(new Date(s.startedAt), { addSuffix: true, locale: tr })}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card className="premium-card bg-slate-900 text-white overflow-hidden relative">
                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-blue-600 filter blur-[80px] opacity-30 animate-pulse"></div>
                    <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-blue-400" />
                            Hızlı Bakış
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6 relative z-10">
                        <div className="p-4 rounded-xl bg-white/10 border border-white/10">
                            <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-1">Başarı Oranı</p>
                            <div className="flex items-end gap-2">
                                <span className="text-3xl font-black">%{Math.round((stats.completedSessionCount / (stats.sessionCount || 1)) * 100)}</span>
                                <span className="text-xs text-green-400 mb-1">
                                    {(stats.completedSessionCount / (stats.sessionCount || 1)) > 0.5 ? '▲ Yüksek' : '▼ Normal'}
                                </span>
                            </div>
                            <div className="w-full h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden">
                                <div
                                    className="h-full bg-blue-500"
                                    style={{ width: `${(stats.completedSessionCount / (stats.sessionCount || 1)) * 100}%` }}
                                />
                            </div>
                        </div>

                        {/* Hide Quick Actions for logic simplicity or keep generic ones */}
                        <div className="py-2">
                            <h4 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-widest">Kısayollar</h4>
                            <div className="space-y-3">
                                <Link href="/admin/reports" className="flex items-center justify-between text-sm p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-white/10">
                                    <span className="text-slate-200">Raporlara Git</span>
                                    <ArrowRight className="h-4 w-4 text-slate-500" />
                                </Link>
                                {isGlobal && (
                                    <Link href="/admin/tenants" className="flex items-center justify-between text-sm p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-white/10">
                                        <span className="text-slate-200">Şirket Yönetimi</span>
                                        <ArrowRight className="h-4 w-4 text-slate-500" />
                                    </Link>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
