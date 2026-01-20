import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/tenants - List all tenants
export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const pageSize = parseInt(searchParams.get('pageSize') || '10');
        const search = searchParams.get('search') || undefined;

        const skip = (page - 1) * pageSize;

        const where = search ? {
            OR: [
                { name: { contains: search } },
                { code: { contains: search } }
            ]
        } : {};

        const [tenants, total] = await Promise.all([
            prisma.tenant.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take: pageSize,
                include: {
                    _count: { select: { users: true, assignments: true } }
                }
            }),
            prisma.tenant.count({ where })
        ]);

        return NextResponse.json({
            success: true,
            data: tenants.map(t => ({
                id: t.id,
                name: t.name,
                code: t.code,
                status: t.status,
                logoUrl: t.logoUrl,
                createdAt: t.createdAt,
                userCount: t._count.users,
                assignmentCount: t._count.assignments
            })),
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
