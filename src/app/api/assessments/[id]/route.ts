import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getTranslations } from '@/lib/actions/translations';

// GET /api/assessments/[id] - Get single assessment with questions
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const assessment = await prisma.assessment.findUnique({
            where: { id },
            include: {
                questions: { orderBy: { order: 'asc' } },
                createdBy: { select: { fullName: true } },
                _count: { select: { assignments: true } }
            }
        });

        if (!assessment) {
            return NextResponse.json(
                { success: false, message: 'Test bulunamadı.' },
                { status: 404 }
            );
        }

        // Resolve translations
        const allKeys = [assessment.titleKey, ...assessment.questions.map(q => q.textKey)];
        const translations = await getTranslations(allKeys, 'tr');

        return NextResponse.json({
            success: true,
            data: {
                id: assessment.id,
                title: translations[assessment.titleKey] || assessment.titleKey,
                titleKey: assessment.titleKey,
                type: assessment.type,
                defaultLang: assessment.defaultLang,
                createdAt: assessment.createdAt,
                creatorName: assessment.createdBy?.fullName || 'Sistem',
                assignmentCount: assessment._count.assignments,
                questions: assessment.questions.map(q => ({
                    id: q.id,
                    text: translations[q.textKey] || q.textKey,
                    textKey: q.textKey,
                    type: q.type,
                    order: q.order,
                    required: q.required,
                    optionsConfig: q.optionsConfig ? JSON.parse(q.optionsConfig) : null
                }))
            }
        });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json(
            { success: false, message: 'Veri alınamadı.' },
            { status: 500 }
        );
    }
}
