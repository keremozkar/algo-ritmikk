'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { createAdminUser } from '@/lib/actions/users';
import { UserPlus } from 'lucide-react';

export function CreateUserDialog() {
    const [open, setOpen] = useState(false);
    // @ts-ignore
    const [state, action, isPending] = useActionState(createAdminUser, { message: '' });

    if (state?.success && open) {
        setOpen(false);
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <UserPlus className="h-4 w-4" /> Yeni Kullanıcı
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Yeni Yönetici Ekle</DialogTitle>
                </DialogHeader>
                <form action={action} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Ad Soyad</Label>
                        <Input name="fullName" required />
                    </div>
                    <div className="space-y-2">
                        <Label>Email</Label>
                        <Input name="email" type="email" required />
                    </div>
                    <div className="space-y-2">
                        <Label>Şifre</Label>
                        <Input name="password" type="password" required minLength={6} />
                    </div>
                    <div className="space-y-2">
                        <Label>Yetki</Label>
                        <Select name="role" defaultValue="EDITOR">
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="SUPER_ADMIN">Süper Admin</SelectItem>
                                <SelectItem value="EDITOR">Editör</SelectItem>
                                <SelectItem value="TENANT_ADMIN">Şirket Yöneticisi</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {state?.message && (
                        <p className={`text-sm ${state.success ? 'text-green-600' : 'text-red-600'}`}>
                            {state.message}
                        </p>
                    )}

                    <Button type="submit" className="w-full" disabled={isPending}>
                        {isPending ? 'Oluşturuluyor...' : 'Kullanıcıyı Kaydet'}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}
