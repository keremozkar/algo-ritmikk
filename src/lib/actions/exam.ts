'use server';

import prisma from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { z } from 'zod';

// #6: Validation schema for exam start
const ExamStartSchema = z.object({
    tenantCode: z.string().min(1, 'Şirket kodu zorunludur.'),
    email: z.string().email('Geçerli bir e-posta adresi giriniz.'),
    fullName: z.string().min(2, 'İsim en az 2 karakter olmalıdır.').max(100, 'İsim çok uzun.'),
    accessCode: z.string().optional(),
    assignmentId: z.string().optional()
});

export type ExamStartState = {
    errors?: {
        tenantCode?: string[];
        email?: string[];
        fullName?: string[];
        accessCode?: string[];
        assignmentId?: string[];
    };
    message?: string | null;
};

export async function startExamSession(prevState: ExamStartState, formData: FormData): Promise<ExamStartState> {
    // Validate input
    const validatedFields = ExamStartSchema.safeParse({
        tenantCode: formData.get('tenantCode'),
        email: formData.get('email'),
        fullName: formData.get('fullName'),
        accessCode: formData.get('accessCode'),
        assignmentId: formData.get('assignmentId')
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Lütfen form alanlarını kontrol ediniz.'
        };
    }

    const { tenantCode, email, fullName, accessCode, assignmentId } = validatedFields.data;

    try {
        // 1. Find Tenant
        const tenant = await prisma.tenant.findUnique({
            where: { code: tenantCode.toUpperCase() }
        });

        if (!tenant) {
            return { message: 'Şirket bulunamadı. Lütfen kodu kontrol ediniz.' };
        }

        if (tenant.status !== 'ACTIVE') {
            return { message: 'Bu şirketin erişimi şu anda pasif durumdadır.' };
        }

        // 2. Find Assignment
        let assignment;
        if (assignmentId) {
            assignment = await prisma.assignment.findUnique({
                where: { id: assignmentId }
            });
        } else if (accessCode) {
            assignment = await prisma.assignment.findUnique({
                where: { accessCode }
            });
        } else {
            // Fallback: Pick the most recent assignment for this tenant
            assignment = await prisma.assignment.findFirst({
                where: { tenantId: tenant.id },
                orderBy: { createdAt: 'desc' }
            });
        }

        if (!assignment) {
            return { message: 'Bu şirket için atanmış bir test bulunamadı.' };
        }

        // Check if assignment is still valid
        if (assignment.validUntil && new Date() > assignment.validUntil) {
            return { message: 'Bu testin geçerlilik süresi dolmuştur.' };
        }

        if (assignment.validFrom && new Date() < assignment.validFrom) {
            return { message: 'Bu test henüz başlamamıştır.' };
        }

        // 3. Find or Create User
        let user = await prisma.user.findFirst({
            where: { email, tenantId: tenant.id }
        });

        if (!user) {
            user = await prisma.user.create({
                data: {
                    email,
                    fullName,
                    tenantId: tenant.id,
                    role: 'PARTICIPANT'
                }
            });
        } else {
            // Update fullName if changed
            if (user.fullName !== fullName) {
                user = await prisma.user.update({
                    where: { id: user.id },
                    data: { fullName }
                });
            }
        }

        // 4. Check for existing session (both STARTED and recent COMPLETED)
        const existingSession = await prisma.session.findFirst({
            where: {
                userId: user.id,
                assignmentId: assignment.id,
                OR: [
                    { status: 'STARTED' },
                    {
                        status: 'COMPLETED',
                        finishedAt: {
                            gte: new Date(Date.now() - 60 * 60 * 1000) // Last hour
                        }
                    }
                ]
            },
            orderBy: { startedAt: 'desc' }
        });

        if (existingSession) {
            if (existingSession.status === 'STARTED') {
                // Resume existing session
                console.log('Resuming existing session:', existingSession.id);
                redirect(`/portal/${tenantCode}/exam/${existingSession.id}`);
            } else {
                // Recently completed, don't allow immediate restart
                return {
                    message: 'Bu testi yakın zamanda tamamladınız. Lütfen daha sonra tekrar deneyiniz.'
                };
            }
        }

        // 5. Create New Session
        const session = await prisma.session.create({
            data: {
                assignmentId: assignment.id,
                userId: user.id,
                status: 'STARTED'
            }
        });

        console.log('New session created:', session.id);

        // 6. Redirect to Exam Runner
        redirect(`/portal/${tenantCode}/exam/${session.id}`);

    } catch (error) {
        // Handle redirect error (Next.js throws redirect as error)
        if (isRedirectError(error)) throw error;

        console.error('Start Exam Session Error:', error);
        return {
            message: 'Oturum başlatılırken bir hata oluştu. Lütfen tekrar deneyiniz.'
        };
    }
}

function isRedirectError(error: any): boolean {
    return error?.digest?.startsWith('NEXT_REDIRECT') || error?.message === 'NEXT_REDIRECT';
}

// Get exam session details for the runner
export async function getExamSession(sessionId: string) {
    try {
        const session = await prisma.session.findUnique({
            where: { id: sessionId },
            include: {
                user: { select: { fullName: true, email: true } },
                assignment: {
                    include: {
                        assessment: {
                            include: {
                                questions: { orderBy: { order: 'asc' } }
                            }
                        },
                        tenant: { select: { name: true, code: true } }
                    }
                },
                answers: {
                    select: { questionId: true, value: true }
                }
            }
        });

        if (!session) {
            return { success: false, message: 'Oturum bulunamadı.' };
        }

        // Resolve question translations
        const questionKeys = session.assignment.assessment.questions.map(q => q.textKey);
        const translations = await prisma.translation.findMany({
            where: { key: { in: questionKeys }, lang: 'tr' }
        });
        const translationMap = translations.reduce((acc, t) => {
            acc[t.key] = t.value;
            return acc;
        }, {} as Record<string, string>);

        return {
            success: true,
            data: {
                ...session,
                assignment: {
                    ...session.assignment,
                    assessment: {
                        ...session.assignment.assessment,
                        questions: session.assignment.assessment.questions.map(q => ({
                            ...q,
                            text: translationMap[q.textKey] || q.textKey
                        }))
                    }
                }
            }
        };
    } catch (error) {
        console.error('Get Exam Session Error:', error);
        return { success: false, message: 'Oturum bilgisi alınamadı.' };
    }
}
