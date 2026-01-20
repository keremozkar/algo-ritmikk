'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { startExamSession } from '@/lib/actions/exam';

const initialState = {
    message: ''
};

export default function ExamStartForm({ tenantCode, assignmentId }: { tenantCode: string, assignmentId: string }) {
    // @ts-ignore
    const [state, formAction, pending] = useActionState(startExamSession, initialState);

    return (
        <form action={formAction} className="space-y-4">
            <input type="hidden" name="tenantCode" value={tenantCode} />
            <input type="hidden" name="assignmentId" value={assignmentId} />
            <div className="space-y-2">
                <Label>E-posta Adresiniz</Label>
                <Input name="email" type="email" placeholder="ornek@sirket.com" required disabled={pending} />
            </div>
            <div className="space-y-2">
                <Label>Adınız Soyadınız</Label>
                <Input name="fullName" placeholder="Ad Soyad" required disabled={pending} />
            </div>
            <div className="space-y-2">
                <Label>Erişim Kodu (Varsa)</Label>
                <Input name="accessCode" placeholder="Size özel kod" disabled={pending} />
            </div>

            {state?.message && (
                <div className="text-red-500 text-sm">
                    {state.message}
                </div>
            )}

            <Button type="submit" className="w-full" disabled={pending}>
                {pending ? 'Başlatılıyor...' : 'Sınava Başla'}
            </Button>
        </form>
    );
}
