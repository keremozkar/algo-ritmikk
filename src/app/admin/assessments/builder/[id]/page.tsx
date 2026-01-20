import { getAssessment } from '@/lib/actions/assessment';
import AssessmentBuilderClient from '@/features/admin/assessments/builder-client';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';

export default async function BuilderPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const assessment = await getAssessment(id);

    if (!assessment) {
        notFound();
    }

    // Fetch translations for questions and title
    const textKeys = [assessment.titleKey, ...assessment.questions.map(q => q.textKey)];
    const translations = await prisma.translation.findMany({
        where: {
            key: { in: textKeys },
            lang: assessment.defaultLang // fallback to 'tr' if needed, mostly 'tr'
        }
    });

    // Create a map for easy lookup
    const textMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    const questionsWithText = assessment.questions.map(q => ({
        ...q,
        text: textMap[q.textKey] || '', // Fallback to empty if not found
        options: q.optionsConfig ? JSON.parse(q.optionsConfig) : []
    }));

    // Transform options for Client (from JSON object array to comma-separated string if needed, 
    // BUT builder-client expects specific format. 
    // Builder client expects: options: string (comma separated) for MULTIPLE_CHOICE
    // Current DB stores optionsConfig as JSON: [{label: 'A', value: 0}, ...]

    const questionsForClient = questionsWithText.map(q => {
        let optionsStr = '';
        if (q.type === 'MULTIPLE_CHOICE' && Array.isArray(q.options)) {
            optionsStr = q.options.map((o: any) => o.label).join(',');
        }
        return {
            id: q.id,
            text: q.text,
            type: q.type,
            options: optionsStr
        };
    });

    return (
        <div className="h-full flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b pb-4">
                <div>
                    <h2 className="text-2xl font-bold">Test Düzenleyici</h2>
                    <p className="text-sm text-muted-foreground">{assessment.id}</p>
                </div>
            </div>

            <div className="flex-1">
                <AssessmentBuilderClient
                    assessmentId={assessment.id}
                    initialQuestions={questionsForClient}
                    initialTitle={textMap[assessment.titleKey]}
                />
            </div>
        </div>
    );
}
