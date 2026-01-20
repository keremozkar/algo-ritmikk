import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Users, FileCheck, CheckCircle2, TrendingUp, ArrowRight } from 'lucide-react';
import { getDashboardStats } from '@/lib/actions/report';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

export default async function AdminDashboardPage() {
    const stats = await getDashboardStats();

    return (
        <div className="space-y-8 subtle-grid min-h-screen -m-6 p-6">
            <div className="flex flex-col gap-1">
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    Hoş Geldiniz, <span className="text-blue-600">Admin</span>
                </h2>
                <p className="text-slate-500 font-medium italic">
                    İşte sisteminizin bugünkü genel durumu.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-4">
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
                            <TrendingUp className="h-3 w-3 mr-1 text-green-500" /> +2 bu ay
                        </p>
                    </CardContent>
                </Card>

                <Card className="premium-card overflow-hidden group">
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:scale-110 transition-transform">
                        <FileCheck size={80} />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Test Tanımı</CardTitle>
                        <div className="p-2 bg-purple-100 rounded-lg">
                            <FileCheck className="h-4 w-4 text-purple-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{stats.assessmentCount}</div>
                        <p className="text-xs text-slate-400 mt-1">Sistemdeki toplam envanter</p>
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
                                stats.recentSessions.map((s, idx) => (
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
                                <span className="text-xs text-green-400 mb-1">▲ 4.2%</span>
                            </div>
                            <div className="w-full h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden">
                                <div
                                    className="h-full bg-blue-500"
                                    style={{ width: `${(stats.completedSessionCount / (stats.sessionCount || 1)) * 100}%` }}
                                />
                            </div>
                        </div>

                        <div className="py-2">
                            <h4 className="text-sm font-bold text-slate-400 mb-4 uppercase tracking-widest">Hızlı Atamalar</h4>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between text-sm p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-white/10">
                                    <span className="text-slate-200">Kişilik Envanteri</span>
                                    <ArrowRight className="h-4 w-4 text-slate-500" />
                                </div>
                                <div className="flex items-center justify-between text-sm p-2 hover:bg-white/5 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-white/10">
                                    <span className="text-slate-200">Teknik Değerlendirme</span>
                                    <ArrowRight className="h-4 w-4 text-slate-500" />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
