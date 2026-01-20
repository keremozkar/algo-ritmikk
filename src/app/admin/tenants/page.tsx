import { getTenants } from '@/lib/actions/tenant';
import { CreateTenantDialog } from '@/features/admin/tenants/create-tenant-dialog';
import prisma from '@/lib/prisma';
import { TenantsClient } from '@/features/admin/tenants/tenants-client';

export default async function TenantsPage() {
    const tenants = await getTenants();

    // Fetch all translation keys for assessments across all tenants
    const allTitleKeys = Array.from(new Set(
        tenants.flatMap(t => t.assignments.map(a => a.assessment.titleKey))
    ));
    const translations = await prisma.translation.findMany({
        where: { key: { in: allTitleKeys }, lang: 'tr' }
    });
    const titleMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900">Şirket Yönetimi</h2>
                    <p className="text-slate-500">Müşteri şirketleri ekleyin ve onlara test/envanter atayın.</p>
                </div>
                <CreateTenantDialog />
            </div>

            <TenantsClient initialData={tenants} titleMap={titleMap} />
        </div>
    );
}
