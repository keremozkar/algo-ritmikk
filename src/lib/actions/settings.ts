'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';

export async function getSettings() {
    // @ts-ignore - Prisma client needs regeneration
    const settings = await prisma.setting.findMany();
    return settings.reduce((acc: Record<string, string>, s: any) => {
        acc[s.key] = s.value;
        return acc;
    }, {} as Record<string, string>);
}

export async function updateSetting(key: string, value: string) {
    // @ts-ignore - Prisma client needs regeneration
    await prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value }
    });
    revalidatePath('/admin/settings');
    return { success: true };
}

export async function updateAdminProfile(prevState: any, formData: FormData) {
    const email = formData.get('email') as string;
    const fullName = formData.get('fullName') as string;
    const password = formData.get('password') as string;
    const userId = formData.get('userId') as string;

    if (!email || !fullName) return { message: 'Email ve İsim zorunludur.' };

    try {
        const updateData: any = { email, fullName };
        if (password && password.length >= 6) {
            updateData.passwordHash = await bcrypt.hash(password, 10);
        }

        await prisma.user.update({
            where: { id: userId },
            data: updateData
        });

        return { message: 'Profil başarıyla güncellendi.', success: true };
    } catch (error) {
        console.error('Profile Update Error:', error);
        return { message: 'Güncelleme sırasında bir hata oluştu.' };
    }
}
