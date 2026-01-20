'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { validateTenantCode } from '@/lib/actions/portal';
import { Building2 } from 'lucide-react';

const initialState = {
    message: '',
};

export default function PortalEntryPage() {
    // @ts-ignore
    const [state, formAction] = useActionState(validateTenantCode, initialState);

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
            <Card className="w-full max-w-md shadow-lg">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                        <Building2 className="h-8 w-8 text-blue-600" />
                    </div>
                    <CardTitle className="text-2xl">Kurumsal Giriş</CardTitle>
                    <CardDescription>
                        Devam etmek için lütfen eğitim departmanınızın paylaştığı şirket kodunu giriniz.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={formAction} className="space-y-4">
                        <div className="space-y-2">
                            <Input
                                name="code"
                                placeholder="Örn: ACME"
                                className="text-center text-lg uppercase tracking-widest h-12"
                                required
                            />
                        </div>
                        {state?.message && (
                            <div className="text-red-500 text-sm text-center font-medium">
                                {state.message}
                            </div>
                        )}
                        <Button className="w-full h-12 text-lg bg-blue-600 hover:bg-blue-700">
                            Devam Et
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
