'use server';

import prisma from '@/lib/prisma';
import { redirect } from 'next/navigation';

export async function validateTenantCode(prevState: any, formData: FormData) {
    const code = formData.get('code') as string;

    if (!code) return { message: 'Lütfen kod giriniz.' };

    const tenant = await prisma.tenant.findUnique({
        where: { code: code.toUpperCase() }
    });

    if (!tenant || tenant.status !== 'ACTIVE') {
        return { message: 'Geçersiz veya pasif şirket kodu.' };
    }

    // Redirect to company specific portal
    redirect(`/portal/${tenant.code}`);
}

export async function getTenantByCode(code: string) {
    const tenant = await prisma.tenant.findUnique({
        where: { code: code.toUpperCase() },
        include: {
            assignments: {
                include: {
                    assessment: {
                        select: { id: true, titleKey: true, type: true }
                    }
                }
            }
        }
    });

    if (!tenant) return null;

    // Resolve titles
    const titleKeys = tenant.assignments.map(a => a.assessment.titleKey);
    const translations = await prisma.translation.findMany({
        where: { key: { in: titleKeys }, lang: 'tr' }
    });
    const titleMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    return {
        ...tenant,
        assignments: tenant.assignments.map(a => ({
            ...a,
            assessment: {
                ...a.assessment,
                title: titleMap[a.assessment.titleKey] || a.assessment.titleKey
            }
        }))
    };
}
