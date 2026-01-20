'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const TenantSchema = z.object({
    name: z.string().min(2, { message: 'Şirket adı en az 2 karakter olmalıdır.' }),
    code: z.string().min(2, { message: 'Şirket kodu en az 2 karakter olmalıdır.' }).toUpperCase(),
});

export type State = {
    errors?: {
        name?: string[];
        code?: string[];
    };
    message?: string | null;
};

export async function createTenant(prevState: State, formData: FormData) {
    const validatedFields = TenantSchema.safeParse({
        name: formData.get('name'),
        code: formData.get('code'),
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Lütfen alanları kontrol ediniz.',
        };
    }

    const { name, code } = validatedFields.data;

    try {
        await prisma.tenant.create({
            data: {
                name,
                code,
                status: 'ACTIVE',
            },
        });
    } catch (error) {
        console.error('Database Error:', error);
        return {
            message: 'Veritabanı hatası: Şirket kodu benzersiz olmalıdır.',
        };
    }

    revalidatePath('/admin/tenants');
    return { message: 'Şirket başarıyla oluşturuldu.' };
}

export async function getTenants() {
    try {
        const tenants = await prisma.tenant.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { users: true, assignments: true }
                },
                assignments: {
                    include: {
                        assessment: {
                            select: { titleKey: true }
                        }
                    }
                }
            }
        });
        return tenants;
    } catch (error) {
        console.error('Failed to fetch tenants:', error);
        throw new Error('Failed to fetch tenants.');
    }
}

import { getCurrentUser, isUserGlobalAdmin } from '@/lib/auth-utils';

export async function getTenantsPaginated(page: number = 1, pageSize: number = 10, search?: string) {
    const user = await getCurrentUser();
    if (!user) throw new Error('Oturum açılmadı.');

    const isGlobal = isUserGlobalAdmin(user);

    try {
        const where: any = {};

        if (search) {
            where.OR = [
                { name: { contains: search } },
                { code: { contains: search } },
            ];
        }

        // If not global admin, only show user's own tenant
        if (!isGlobal) {
            if (!user.tenantId) return { items: [], total: 0 };
            where.id = user.tenantId;
        }

        const [total, items] = await Promise.all([
            prisma.tenant.count({ where }),
            prisma.tenant.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                include: {
                    _count: {
                        select: { users: true, assignments: true }
                    },
                    assignments: {
                        include: {
                            assessment: {
                                select: { titleKey: true }
                            }
                        }
                    }
                }
            }),
        ]);

        return { items, total };
    } catch (error) {
        console.error('Failed to fetch paginated tenants:', error);
        throw new Error('Şirketler listelenirken bir hata oluştu.');
    }
}

export async function deleteTenant(id: string) {
    try {
        await prisma.$transaction(async (tx) => {
            // 1. Get all assignments
            const assignments = await tx.assignment.findMany({
                where: { tenantId: id },
                select: { id: true }
            });
            const assignmentIds = assignments.map(a => a.id);

            // 2. Delete all answers and sessions related to assignments
            if (assignmentIds.length > 0) {
                await tx.answer.deleteMany({
                    where: { session: { assignmentId: { in: assignmentIds } } }
                });
                await tx.session.deleteMany({
                    where: { assignmentId: { in: assignmentIds } }
                });
                await tx.assignment.deleteMany({
                    where: { tenantId: id }
                });
            }

            // 3. Delete all users
            await tx.user.deleteMany({
                where: { tenantId: id }
            });

            // 4. Finally delete the tenant
            await tx.tenant.delete({
                where: { id }
            });
        });

        revalidatePath('/admin/tenants');
        return { success: true };
    } catch (error) {
        console.error('Delete Tenant Error:', error);
        return {
            success: false,
            message: error instanceof Error ? error.message : 'Şirket silinirken bir hata oluştu.'
        };
    }
}

export async function bulkDeleteTenants(ids: string[]) {
    try {
        await prisma.$transaction(async (tx) => {
            // Bulk delete logic for each tenant
            for (const id of ids) {
                const assignments = await tx.assignment.findMany({
                    where: { tenantId: id },
                    select: { id: true }
                });
                const assignmentIds = assignments.map(a => a.id);

                if (assignmentIds.length > 0) {
                    await tx.answer.deleteMany({
                        where: { session: { assignmentId: { in: assignmentIds } } }
                    });
                    await tx.session.deleteMany({
                        where: { assignmentId: { in: assignmentIds } }
                    });
                    await tx.assignment.deleteMany({
                        where: { tenantId: id }
                    });
                }

                await tx.user.deleteMany({
                    where: { tenantId: id }
                });
            }

            await tx.tenant.deleteMany({
                where: { id: { in: ids } }
            });
        });

        revalidatePath('/admin/tenants');
        return { success: true };
    } catch (error) {
        console.error('Bulk Delete Tenants Error:', error);
        return { success: false, message: 'Toplu silme işlemi sırasında bir hata oluştu.' };
    }
}
