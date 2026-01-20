'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';

export async function getAdminUsers() {
    return await prisma.user.findMany({
        where: {
            role: { in: ['SUPER_ADMIN', 'EDITOR', 'TENANT_ADMIN'] }
        },
        orderBy: { createdAt: 'desc' }
    });
}

export async function createAdminUser(prevState: any, formData: FormData) {
    const email = formData.get('email') as string;
    const fullName = formData.get('fullName') as string;
    const password = formData.get('password') as string;
    const role = formData.get('role') as string;

    if (!email || !fullName || !password) {
        return { message: 'Tüm alanlar zorunludur.' };
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);
        await prisma.user.create({
            data: {
                email,
                fullName,
                passwordHash,
                role: role || 'EDITOR'
            }
        });
        revalidatePath('/admin/settings');
        return { message: 'Kullanıcı oluşturuldu.', success: true };
    } catch (error) {
        console.error('Create User Error:', error);
        return { message: 'Email adresi zaten kullanımda olabilir.' };
    }
}

export async function deleteUser(userId: string) {
    try {
        await prisma.user.delete({ where: { id: userId } });
        revalidatePath('/admin/settings');
        return { success: true };
    } catch (error) {
        return { success: false };
    }
}
