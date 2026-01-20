import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import ExamRunnerClient from '@/features/portal/exam-runner/client';

export default async function ExamRunnerPage({ params }: { params: Promise<{ tenantCode: string, sessionId: string }> }) {
    const { sessionId } = await params;
    // 1. Fetch Session & Validation
    const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: {
            answers: true,
            assignment: {
                include: {
                    assessment: {
                        include: {
                            questions: {
                                orderBy: { order: 'asc' },
                            }
                        }
                    }
                }
            }
        }
    });

    if (!session || session.status === 'COMPLETED') {
        // If completed, maybe redirect to result page?
        // For now, allow re-entry or show 'Completed' message
        if (session?.status === 'COMPLETED') return <div className="p-8 text-center text-2xl">Test tamamlandı. Teşekkürler.</div>;
        notFound();
    }

    const assessment = session.assignment.assessment;

    // Transform questions for client
    // In a real app we would use the Translation service to get the correct text for 'tr' or user locale
    // For prototype, we assume the text is in the question.textKey? No, we simply fetch the translation or mock it.
    // Let's rely on the client to fetch translations or put them here.
    // To keep it simple: We will fetch translations for the questions now.

    const questionKeys = assessment.questions.map(q => q.textKey);
    const translations = await prisma.translation.findMany({
        where: { key: { in: questionKeys }, lang: 'tr' } // Hardcoded TR for MVP
    });
    const textMap = translations.reduce((acc, t) => ({ ...acc, [t.key]: t.value }), {} as Record<string, string>);

    const questionsPayload = assessment.questions.map(q => ({
        id: q.id,
        text: textMap[q.textKey] || 'Soru metni yüklenemedi',
        type: q.type,
        optionsConfig: q.optionsConfig,
        sectionTitle: q.sectionTitle,
        sectionDescription: q.sectionDescription
    }));

    const initialAnswers = session.answers.reduce((acc, a) => ({ ...acc, [a.questionId]: a.value || '' }), {} as Record<string, string>);

    return (
        <ExamRunnerClient
            sessionId={session.id}
            questions={questionsPayload}
            startTime={session.startedAt.toISOString()}
            initialAnswers={initialAnswers}
        />
    );
}
