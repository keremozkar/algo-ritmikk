'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateAdminProfile } from '@/lib/actions/settings';

export function ProfileForm({ user }: { user: { id: string, name: string, email: string } }) {
    // @ts-ignore
    const [state, action, isPending] = useActionState(updateAdminProfile, { message: '' });

    return (
        <form action={action} className="space-y-4 max-w-md">
            <input type="hidden" name="userId" value={user.id} />

            <div className="space-y-2">
                <Label htmlFor="fullName">Ad Soyad</Label>
                <Input id="fullName" name="fullName" defaultValue={user.name} required />
            </div>

            <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" defaultValue={user.email} required />
            </div>

            <div className="space-y-2">
                <Label htmlFor="password">Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)</Label>
                <Input id="password" name="password" type="password" minLength={6} />
            </div>

            {state?.message && (
                <div className={`text-sm p-3 rounded ${state.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {state.message}
                </div>
            )}

            <Button type="submit" disabled={isPending}>
                {isPending ? 'Güncelleniyor...' : 'Profili Kaydet'}
            </Button>
        </form>
    );
}
