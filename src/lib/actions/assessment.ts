'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export async function createAssessment(prevState: any, formData: FormData) {
    const session = await auth();
    const title = formData.get('title') as string;
    const type = formData.get('type') as string;

    if (!title) return { message: 'Başlık zorunludur.' };

    const titleKey = `assessment.${Date.now()}.title`;

    try {
        const assessment = await prisma.$transaction(async (tx) => {
            await tx.translation.create({
                data: {
                    key: titleKey,
                    lang: 'tr',
                    value: title,
                },
            });

            return await tx.assessment.create({
                data: {
                    titleKey,
                    type: type || 'TEST',
                    defaultLang: 'tr',
                    createdById: session?.user?.id as string | undefined,
                },
            });
        });

        redirect(`/admin/assessments/builder/${assessment.id}`);
    } catch (error) {
        if (isRedirectError(error)) throw error;
        console.error('Create Assessment Error:', error);
        return { message: 'Test oluşturulurken bir hata oluştu.' };
    }
}

export async function getAssessments() {
    const assessments = await prisma.assessment.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
            createdBy: { select: { fullName: true } },
            _count: { select: { questions: true, assignments: true } }
        }
    });

    const titleKeys = assessments.map(a => a.titleKey);
    const translations = await prisma.translation.findMany({
        where: { key: { in: titleKeys }, lang: 'tr' }
    });
    const titleMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    return assessments.map((a) => ({
        id: a.id,
        titleKey: a.titleKey,
        type: a.type,
        defaultLang: a.defaultLang,
        createdAt: a.createdAt,
        title: titleMap[a.titleKey] || a.titleKey,
        creatorName: a.createdBy?.fullName || 'Sistem',
        questionCount: a._count.questions,
        assignmentCount: a._count.assignments
    }));
}

function isRedirectError(error: any) {
    return error?.digest?.startsWith('NEXT_REDIRECT') || error?.message === 'NEXT_REDIRECT';
}

export async function updateAssessmentTitle(id: string, newTitle: string) {
    const assessment = await prisma.assessment.findUnique({
        where: { id },
        select: { titleKey: true, defaultLang: true }
    });

    if (!assessment) return { success: false, message: 'Test bulunamadı.' };

    await prisma.translation.upsert({
        where: {
            key_lang: { key: assessment.titleKey, lang: assessment.defaultLang }
        },
        update: { value: newTitle },
        create: {
            key: assessment.titleKey,
            lang: assessment.defaultLang,
            value: newTitle
        }
    });

    revalidatePath(`/admin/assessments/builder/${id}`);
    revalidatePath(`/admin/assessments`);
    return { success: true };
}

export type QuestionDraft = {
    id: string;
    text: string;
    type: string;
    options: any; // JSON object or array
    sectionTitle?: string;
    sectionDescription?: string;
};

export async function saveAssessmentQuestions(assessmentId: string, questions: QuestionDraft[]) {
    try {
        await prisma.$transaction(async (tx) => {
            const currentQuestions = await tx.question.findMany({
                where: { assessmentId },
                select: { id: true, textKey: true }
            });

            await tx.question.deleteMany({
                where: { assessmentId }
            });

            for (const [index, q] of questions.entries()) {
                let qKey = currentQuestions.find(cq => cq.id === q.id)?.textKey;

                if (!qKey) {
                    qKey = `question.${assessmentId}.${Date.now()}.${index}.text`;
                }

                await tx.translation.upsert({
                    where: { key_lang: { key: qKey, lang: 'tr' } },
                    update: { value: q.text },
                    create: { key: qKey, lang: 'tr', value: q.text }
                });

                await tx.question.create({
                    data: {
                        assessmentId,
                        type: q.type,
                        order: index,
                        textKey: qKey,
                        optionsConfig: JSON.stringify(q.options),
                        required: true,
                        sectionTitle: q.sectionTitle || null,
                        sectionDescription: q.sectionDescription || null
                    }
                });
            }
        });

        revalidatePath(`/admin/assessments/builder/${assessmentId}`);
        return { success: true };
    } catch (error) {
        console.error('Save Error:', error);
        return { success: false, message: 'Kaydedilemedi' };
    }
}

export async function getAssessment(id: string) {
    return await prisma.assessment.findUnique({
        where: { id },
        include: { questions: { orderBy: { order: 'asc' } } }
    });
}

// #2: Cascade delete with transaction
export async function deleteAssessment(id: string) {
    try {
        await prisma.$transaction(async (tx) => {
            // Get the assessment to find related data
            const assessment = await tx.assessment.findUnique({
                where: { id },
                include: {
                    questions: { select: { id: true, textKey: true } },
                    assignments: {
                        select: {
                            id: true,
                            sessions: {
                                select: { id: true }
                            }
                        }
                    }
                }
            });

            if (!assessment) {
                throw new Error('Test bulunamadı.');
            }

            // Collect all session IDs
            const sessionIds = assessment.assignments.flatMap(a => a.sessions.map(s => s.id));

            // Delete answers for all sessions
            if (sessionIds.length > 0) {
                await tx.answer.deleteMany({
                    where: { sessionId: { in: sessionIds } }
                });
            }

            // Delete all sessions
            const assignmentIds = assessment.assignments.map(a => a.id);
            if (assignmentIds.length > 0) {
                await tx.session.deleteMany({
                    where: { assignmentId: { in: assignmentIds } }
                });
            }

            // Delete all assignments
            await tx.assignment.deleteMany({
                where: { assessmentId: id }
            });

            // Delete all questions and their answers
            const questionIds = assessment.questions.map(q => q.id);
            if (questionIds.length > 0) {
                await tx.answer.deleteMany({
                    where: { questionId: { in: questionIds } }
                });
            }

            await tx.question.deleteMany({
                where: { assessmentId: id }
            });

            // Delete translations for questions
            const questionTextKeys = assessment.questions.map(q => q.textKey);
            if (questionTextKeys.length > 0) {
                await tx.translation.deleteMany({
                    where: { key: { in: questionTextKeys } }
                });
            }

            // Delete the assessment title translation
            await tx.translation.deleteMany({
                where: { key: assessment.titleKey }
            });

            // Finally delete the assessment
            await tx.assessment.delete({
                where: { id }
            });
        });

        revalidatePath('/admin/assessments');
        return { success: true };
    } catch (error) {
        console.error('Delete Assessment Error:', error);
        const message = error instanceof Error ? error.message : 'Test silinemedi. Beklenmedik bir hata oluştu.';
        return { success: false, message };
    }
}

// Paginated assessments for listing
export async function getAssessmentsPaginated(page: number = 1, pageSize: number = 10, search?: string) {
    const skip = (page - 1) * pageSize;

    const where = search ? {
        OR: [
            { titleKey: { contains: search } },
            { type: { contains: search } }
        ]
    } : {};

    const [assessments, total] = await Promise.all([
        prisma.assessment.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip,
            take: pageSize,
            include: {
                createdBy: { select: { fullName: true } },
                _count: { select: { questions: true, assignments: true } }
            }
        }),
        prisma.assessment.count({ where })
    ]);

    // Resolve translations
    const titleKeys = assessments.map(a => a.titleKey);
    const translations = await prisma.translation.findMany({
        where: { key: { in: titleKeys }, lang: 'tr' }
    });
    const titleMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    return {
        data: assessments.map((a) => ({
            id: a.id,
            titleKey: a.titleKey,
            type: a.type,
            defaultLang: a.defaultLang,
            createdAt: a.createdAt,
            title: titleMap[a.titleKey] || a.titleKey,
            creatorName: a.createdBy?.fullName || 'Sistem',
            questionCount: a._count.questions,
            assignmentCount: a._count.assignments
        })),
        pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize)
        }
    };
}

// Bulk delete assessments
export async function bulkDeleteAssessments(ids: string[]) {
    try {
        let successCount = 0;
        let failCount = 0;

        for (const id of ids) {
            const result = await deleteAssessment(id);
            if (result.success) {
                successCount++;
            } else {
                failCount++;
            }
        }

        revalidatePath('/admin/assessments');
        return {
            success: true,
            message: `${successCount} test silindi${failCount > 0 ? `, ${failCount} test silinemedi` : ''}.`
        };
    } catch (error) {
        console.error('Bulk Delete Error:', error);
        return { success: false, message: 'Toplu silme işlemi başarısız oldu.' };
    }
}
