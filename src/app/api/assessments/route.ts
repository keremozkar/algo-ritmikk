import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getTranslations } from '@/lib/actions/translations';

// GET /api/assessments - List all assessments
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const pageSize = parseInt(searchParams.get('pageSize') || '10');
        const search = searchParams.get('search') || undefined;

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
        const titleMap = await getTranslations(titleKeys, 'tr');

        const data = assessments.map((a) => ({
            id: a.id,
            titleKey: a.titleKey,
            title: titleMap[a.titleKey] || a.titleKey,
            type: a.type,
            defaultLang: a.defaultLang,
            createdAt: a.createdAt,
            creatorName: a.createdBy?.fullName || 'Sistem',
            questionCount: a._count.questions,
            assignmentCount: a._count.assignments
        }));

        return NextResponse.json({
            success: true,
            data,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize)
            }
        });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json(
            { success: false, message: 'Veriler alınamadı.' },
            { status: 500 }
        );
    }
}
