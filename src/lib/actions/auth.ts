'use server';

import { signIn } from '@/auth';
import { AuthError } from 'next-auth';

export async function authenticate(prevState: any, formData: FormData) {
    try {
        await signIn('credentials', {
            ...Object.fromEntries(formData),
            redirectTo: '/admin/dashboard',
        });
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case 'CredentialsSignin':
                    return { message: 'Geçersiz e-posta veya şifre.' };
                default:
                    return { message: 'Bir hata oluştu.' };
            }
        }
        // Very important: Next.js redirects throw an error, we must rethrow it!
        throw error;
    }
}
