'use server';

import prisma from '@/lib/prisma';
import { getTranslations } from './translations';

import { getCurrentUser, isUserGlobalAdmin } from '@/lib/auth-utils';

export async function getReports(filters?: { tenantId?: string; assessmentId?: string }) {
    const user = await getCurrentUser();
    if (!user) return [];

    const isGlobal = isUserGlobalAdmin(user);

    try {
        const queryWhere: any = {
            // ...(filters?.tenantId && { assignment: { tenantId: filters.tenantId } }),
            ...(filters?.assessmentId && { assignment: { assessmentId: filters.assessmentId } }),
        };

        // If not global admin, force user's own tenant
        if (!isGlobal) {
            queryWhere.assignment = { ...queryWhere.assignment, tenantId: user.tenantId };
        } else if (filters?.tenantId) {
            // Global admin can choose specific tenant
            queryWhere.assignment = { ...queryWhere.assignment, tenantId: filters.tenantId };
        }

        const sessions = await prisma.session.findMany({
            where: queryWhere,
            include: {
                user: {
                    select: {
                        fullName: true,
                        email: true,
                    }
                },
                assignment: {
                    include: {
                        tenant: { select: { name: true, id: true } },
                        assessment: {
                            include: {
                                questions: { select: { id: true, textKey: true, order: true } }
                            }
                        }
                    }
                },
                answers: {
                    include: {
                        question: { select: { id: true, textKey: true, order: true } }
                    }
                }
            },
            orderBy: { finishedAt: 'desc' }
        });

        // Resolve translations for all keys
        const allLocaleKeys = new Set<string>();
        sessions.forEach(s => {
            allLocaleKeys.add(s.assignment.assessment.titleKey);
            s.assignment.assessment.questions.forEach(q => allLocaleKeys.add(q.textKey));
        });

        const transMap = await getTranslations(Array.from(allLocaleKeys), 'tr');

        return sessions.map(s => {
            // Map answers by questionId for easier lookup
            const answerMap = new Map(s.answers.map(a => [a.questionId, a.value]));

            // We want to show ALL questions from the assessment, even if not answered
            const questionsWithAnswers = s.assignment.assessment.questions
                .sort((a, b) => a.order - b.order)
                .map(q => ({
                    questionId: q.id,
                    questionText: transMap[q.textKey] || q.textKey,
                    answer: answerMap.get(q.id) || 'Cevaplanmadı'
                }));

            return {
                id: s.id,
                userName: s.user.fullName,
                userEmail: s.user.email,
                tenantName: s.assignment.tenant.name,
                tenantId: s.assignment.tenant.id,
                assessmentTitle: transMap[s.assignment.assessment.titleKey] || s.assignment.assessment.titleKey,
                assessmentId: s.assignment.assessment.id,
                status: s.status,
                startedAt: s.startedAt.toISOString(),
                finishedAt: s.finishedAt?.toISOString() || null,
                answers: questionsWithAnswers
            };
        });
    } catch (error) {
        console.error('Get Reports Error:', error);
        return [];
    }
}

export async function getReportFilters() {
    const user = await getCurrentUser();
    if (!user) return { tenants: [], assessments: [] };
    const isGlobal = isUserGlobalAdmin(user);

    let tenants: any[] = [];
    if (isGlobal) {
        tenants = await prisma.tenant.findMany({ select: { id: true, name: true } });
    } else if (user.tenantId) {
        tenants = await prisma.tenant.findMany({ where: { id: user.tenantId }, select: { id: true, name: true } });
    }

    const assessments = await prisma.assessment.findMany({ select: { id: true, titleKey: true } });
    const titles = await getTranslations(assessments.map(a => a.titleKey), 'tr');

    return {
        tenants,
        assessments: assessments.map(a => ({
            id: a.id,
            title: titles[a.titleKey] || a.titleKey
        }))
    };
}

export async function getDashboardStats() {
    const user = await getCurrentUser();
    if (!user) return null;
    const isGlobal = isUserGlobalAdmin(user);

    try {
        const where: any = {};
        if (!isGlobal) {
            where.assignment = { tenantId: user.tenantId };
        }

        const [tenantCount, assessmentCount, sessionCount, completedSessionCount] = await Promise.all([
            isGlobal ? prisma.tenant.count() : 1,
            prisma.assessment.count(),
            prisma.session.count({ where }),
            prisma.session.count({ where: { ...where, status: 'COMPLETED' } })
        ]);

        const recentSessions = await prisma.session.findMany({
            where,
            take: 5,
            orderBy: { startedAt: 'desc' },
            include: {
                user: { select: { fullName: true } },
                assignment: {
                    include: {
                        tenant: { select: { name: true } },
                        assessment: { select: { titleKey: true } }
                    }
                }
            }
        });

        // Translate titles for recent sessions
        const recentTitleKeys = Array.from(new Set(recentSessions.map(s => s.assignment.assessment.titleKey)));
        const transMap = await getTranslations(recentTitleKeys, 'tr');
        const titleMap = transMap; // Alias for consistency if needed or just use transMap

        return {
            tenantCount,
            assessmentCount,
            sessionCount,
            completedSessionCount,
            recentSessions: recentSessions.map(s => ({
                id: s.id,
                status: s.status,
                startedAt: s.startedAt,
                userName: s.user.fullName,
                tenantName: s.assignment.tenant.name,
                assessmentTitle: transMap[s.assignment.assessment.titleKey] || s.assignment.assessment.titleKey
            }))
        };
    } catch (e) {
        console.error('Dashboard Stats Error:', e);
        return {
            tenantCount: 0,
            assessmentCount: 0,
            sessionCount: 0,
            completedSessionCount: 0,
            recentSessions: []
        };
    }
}

export async function getSessionDetail(sessionId: string) {
    try {
        const session = await prisma.session.findUnique({
            where: { id: sessionId },
            include: {
                user: {
                    select: {
                        fullName: true,
                        email: true,
                    }
                },
                assignment: {
                    include: {
                        tenant: { select: { name: true, id: true } },
                        assessment: {
                            include: {
                                questions: {
                                    select: { id: true, textKey: true, order: true },
                                    orderBy: { order: 'asc' }
                                }
                            }
                        }
                    }
                },
                answers: {
                    select: {
                        questionId: true,
                        value: true,
                    }
                }
            }
        });

        return session;
    } catch (error) {
        console.error('Get Session Detail Error:', error);
        return null;
    }
}

// Bulk delete sessions (for admin)
export async function bulkDeleteSessions(sessionIds: string[]) {
    try {
        // Use transaction to ensure atomicity
        await prisma.$transaction(async (tx) => {
            // First delete all answers for these sessions
            await tx.answer.deleteMany({
                where: {
                    sessionId: { in: sessionIds }
                }
            });

            // Then delete the sessions
            await tx.session.deleteMany({
                where: {
                    id: { in: sessionIds }
                }
            });
        });

        return {
            success: true,
            message: `${sessionIds.length} oturum başarıyla silindi.`
        };
    } catch (error) {
        console.error('Bulk Delete Sessions Error:', error);
        return {
            success: false,
            message: 'Oturumlar silinirken hata oluştu.'
        };
    }
}
