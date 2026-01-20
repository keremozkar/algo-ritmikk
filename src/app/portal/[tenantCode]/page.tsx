import { getTenantByCode } from '@/lib/actions/portal';
import { notFound } from 'next/navigation';
import { PortalAssessmentsList } from '@/features/portal/portal-assessment-list';

export default async function TenantPortalPage({ params }: { params: Promise<{ tenantCode: string }> }) {
    const { tenantCode } = await params;
    const tenant = await getTenantByCode(tenantCode);

    if (!tenant || tenant.status !== 'ACTIVE') {
        notFound();
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Elegant Header */}
            <div className="bg-white border-b shadow-sm">
                <header className="mx-auto max-w-5xl px-6 py-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {tenant.logoUrl ? (
                            <img src={tenant.logoUrl} alt={tenant.name} className="h-10 object-contain" />
                        ) : (
                            <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center text-white font-bold">
                                {tenant.name.charAt(0)}
                            </div>
                        )}
                        <div>
                            <h1 className="text-xl font-bold text-slate-900">{tenant.name}</h1>
                            <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">Değerlendirme Portalı</p>
                        </div>
                    </div>
                </header>
            </div>

            <main className="mx-auto max-w-5xl px-6 py-12">
                <div className="mb-10 text-center md:text-left">
                    <h2 className="text-3xl font-extrabold text-slate-900">Hoş Geldiniz</h2>
                    <p className="text-lg text-slate-600 mt-2">Platform üzerinden size atanmış olan değerlendirmelere aşağıdan ulaşabilirsiniz.</p>
                </div>

                <PortalAssessmentsList
                    tenant={tenant}
                    assignments={tenant.assignments || []}
                />

                <footer className="mt-20 pt-8 border-t text-center text-slate-400 text-sm">
                    &copy; 2026 EduCore Assessment Systems. Tüm hakları saklıdır.
                </footer>
            </main>
        </div>
    );
}
