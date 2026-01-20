'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

import { getCurrentUser, isUserGlobalAdmin } from '@/lib/auth-utils';

export async function assignAssessment(tenantId: string, assessmentId: string, validFrom?: Date | null, validUntil?: Date | null) {
    const user = await getCurrentUser();
    if (!user || !isUserGlobalAdmin(user)) {
        return { success: false, message: 'Bu işlem için yetkiniz yok.' };
    }

    try {
        // Check if already assigned
        const existing = await prisma.assignment.findFirst({
            where: { tenantId, assessmentId }
        });

        if (existing) {
            return { success: false, message: 'Bu test zaten bu şirkete atanmış.' };
        }

        await prisma.assignment.create({
            data: {
                tenantId,
                assessmentId,
                accessCode: `ACCESS-${Math.floor(Math.random() * 10000)}`, // Generate simple access code
                validFrom: validFrom || new Date(), // Start now by default
                validUntil: validUntil || null,
            }
        });

        revalidatePath('/admin/tenants');
        return { success: true, message: 'Test başarıyla atandı.' };
    } catch (error) {
        console.error('Assign Error:', error);
        return { success: false, message: 'İşlem sırasında bir hata oluştu.' };
    }
}

export async function removeAssignment(assignmentId: string) {
    const user = await getCurrentUser();
    if (!user || !isUserGlobalAdmin(user)) {
        return { success: false, message: 'Bu işlem için yetkiniz yok.' };
    }

    try {
        // First, find all sessions linked to this assignment
        const sessions = await prisma.session.findMany({
            where: { assignmentId },
            select: { id: true }
        });

        const sessionIds = sessions.map(s => s.id);

        // Delete answers linked to these sessions
        if (sessionIds.length > 0) {
            await prisma.answer.deleteMany({
                where: { sessionId: { in: sessionIds } }
            });
        }

        // Delete all sessions linked to this assignment
        await prisma.session.deleteMany({
            where: { assignmentId }
        });

        // Now delete the assignment
        await prisma.assignment.delete({
            where: { id: assignmentId }
        });

        revalidatePath('/admin/tenants');
        return { success: true, message: 'Atama ve bağlı tüm veriler başarıyla kaldırıldı.' };
    } catch (error) {
        console.error('Remove Assignment Error:', error);
        return { success: false, message: 'Atama kaldırılamadı. Bir hata oluştu.' };
    }
}

export async function getAssessmentsList() {
    const assessments = await prisma.assessment.findMany({
        select: { id: true, titleKey: true }
    });

    const titleKeys = assessments.map(a => a.titleKey);
    const translations = await prisma.translation.findMany({
        where: { key: { in: titleKeys }, lang: 'tr' }
    });
    const titleMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    return assessments.map(a => ({
        id: a.id,
        title: titleMap[a.titleKey] || a.titleKey
    }));
}
