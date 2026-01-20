import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export async function getSession() {
    return await auth();
}

export async function getCurrentUser() {
    const session = await getSession();
    if (!session?.user) return null;
    return session.user;
}

export async function requireAdmin() {
    const user = await getCurrentUser();
    const allowedRoles = ['ADMIN', 'SUPER_ADMIN', 'TENANT_ADMIN'];
    if (!user || !allowedRoles.includes(user.role as string)) {
        redirect('/login');
    }
    return user;
}

export async function isGlobalAdmin() {
    const user = await getCurrentUser();
    return (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && user.email === 'test@test.com';
}

export function isUserGlobalAdmin(user: { role: string, email?: string | null }) {
    return (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && user.email === 'test@test.com';
}
