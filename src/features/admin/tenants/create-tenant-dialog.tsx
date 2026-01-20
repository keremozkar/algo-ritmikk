'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createTenant } from '@/lib/actions/tenant';
import { Plus } from 'lucide-react';

const initialState = {
    message: null,
    errors: undefined,
};
export function CreateTenantDialog() {
    const [open, setOpen] = useState(false);
    // @ts-ignore - types conflict sometimes with server actions
    const [state, dispatch] = useActionState(createTenant, initialState);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="mr-2 h-4 w-4" />
                    Yeni Şirket
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Şirket Oluştur</DialogTitle>
                    <DialogDescription>
                        Yeni bir müşteri şirketi ekleyin. Şirket kodu benzersiz olmalıdır.
                    </DialogDescription>
                </DialogHeader>
                <form action={dispatch}>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                                Şirket Adı
                            </Label>
                            <Input
                                id="name"
                                name="name"
                                className="col-span-3"
                                placeholder="Örn: Acme A.Ş."
                                required
                            />
                        </div>
                        {state.errors?.name && (
                            <p className="text-red-500 text-xs text-right">{state.errors.name}</p>
                        )}

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="code" className="text-right">
                                Kod
                            </Label>
                            <Input
                                id="code"
                                name="code"
                                className="col-span-3"
                                placeholder="ACME"
                                required
                            />
                        </div>
                        {state.errors?.code && (
                            <p className="text-red-500 text-xs text-right">{state.errors.code}</p>
                        )}

                        {state.message && (
                            <div className="rounded bg-blue-50 p-2 text-sm text-blue-700">
                                {state.message}
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button type="submit">Oluştur</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
