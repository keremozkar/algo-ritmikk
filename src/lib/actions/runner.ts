'use server';

import prisma from '@/lib/prisma';

// #3: Fixed to use upsert to avoid duplicate answers
export async function saveAnswer(sessionId: string, questionId: string, value: string) {
    console.log('saveAnswer called with:', { sessionId, questionId, value });

    try {
        // Upsert: Create if doesn't exist, update if exists
        const result = await prisma.answer.upsert({
            where: {
                sessionId_questionId: {
                    sessionId,
                    questionId
                }
            },
            update: {
                value,
                responseTime: 0
            },
            create: {
                sessionId,
                questionId,
                value,
                responseTime: 0
            }
        });

        console.log('Answer saved successfully:', result.id);
        return { success: true };
    } catch (error: any) {
        console.error('Save Answer Error:', error);
        console.error('Error details:', {
            message: error.message,
            code: error.code,
            meta: error.meta
        });
        return { success: false, message: error.message || 'Cevap kaydedilemedi.' };
    }
}

export async function finishExam(sessionId: string) {
    try {
        await prisma.session.update({
            where: { id: sessionId },
            data: { status: 'COMPLETED', finishedAt: new Date() }
        });
        return { success: true };
    } catch (error) {
        console.error('Finish Exam Error:', error);
        return { success: false, message: 'Sınav tamamlanamadı.' };
    }
}

// Get session with answers for resume functionality
export async function getSessionWithAnswers(sessionId: string) {
    try {
        const session = await prisma.session.findUnique({
            where: { id: sessionId },
            include: {
                answers: {
                    select: {
                        questionId: true,
                        value: true
                    }
                },
                assignment: {
                    include: {
                        assessment: {
                            include: {
                                questions: {
                                    orderBy: { order: 'asc' }
                                }
                            }
                        }
                    }
                }
            }
        });

        if (!session) {
            return { success: false, message: 'Oturum bulunamadı.' };
        }

        return { success: true, data: session };
    } catch (error) {
        console.error('Get Session Error:', error);
        return { success: false, message: 'Oturum bilgisi alınamadı.' };
    }
}
