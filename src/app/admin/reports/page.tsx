import { getReports, getReportFilters } from '@/lib/actions/report';
import { ReportsClient } from '@/features/admin/reports/reports-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building2, CheckCircle2 } from 'lucide-react';

export default async function ReportsPage() {
    const reports = await getReports();
    const filterOptions = await getReportFilters();

    // Calc Summary stats
    const totalSessions = reports.length;
    const uniqueTenants = new Set(reports.map(r => r.tenantId)).size;
    const uniqueParticipants = new Set(reports.map(r => r.userEmail)).size;

    return (
        <div className="space-y-8 subtle-grid min-h-screen -m-6 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">Raporlar & Analiz</h2>
                    <p className="text-slate-500 font-medium">Tamamlanan tüm test oturumlarını ve detaylı cevapları buradan yönetin.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="premium-card overflow-hidden group">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Toplam Oturum</CardTitle>
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <CheckCircle2 className="h-4 w-4 text-blue-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{totalSessions}</div>
                        <p className="text-xs text-slate-400 mt-1">Sistemdeki tüm kayıtlı oturumlar</p>
                    </CardContent>
                </Card>

                <Card className="premium-card overflow-hidden group">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Aktif Şirket</CardTitle>
                        <div className="p-2 bg-purple-100 rounded-lg">
                            <Building2 className="h-4 w-4 text-purple-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{uniqueTenants}</div>
                        <p className="text-xs text-slate-400 mt-1">Raporu bulunan aktif şirket sayısı</p>
                    </CardContent>
                </Card>

                <Card className="premium-card overflow-hidden group">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                        <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Tekil Katılımcı</CardTitle>
                        <div className="p-2 bg-green-100 rounded-lg">
                            <Users className="h-4 w-4 text-green-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-black text-slate-900">{uniqueParticipants}</div>
                        <p className="text-xs text-slate-400 mt-1">Sistemi kullanan toplam farklı kişi</p>
                    </CardContent>
                </Card>
            </div>

            <ReportsClient initialData={reports} filterOptions={filterOptions} />
        </div>
    );
}
