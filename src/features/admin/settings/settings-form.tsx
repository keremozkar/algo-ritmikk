'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateSetting } from '@/lib/actions/settings';
import { useToast } from '@/hooks/use-toast';

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
    const [logoUrl, setLogoUrl] = useState(settings['BRAND_LOGO_URL'] || '');
    const { toast } = useToast();
    const [isPending, setIsPending] = useState(false);

    const handleSave = async () => {
        setIsPending(true);
        const res = await updateSetting('BRAND_LOGO_URL', logoUrl);
        setIsPending(false);
        if (res.success) {
            toast({ title: 'Başarılı', description: 'Logo ayarları güncellendi.' });
        }
    };

    return (
        <div className="space-y-6 max-w-lg">
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="logoUrl">Şirket Logo URL (Harici Link)</Label>
                    <Input
                        id="logoUrl"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="https://example.com/logo.png"
                    />
                    <p className="text-xs text-slate-500">Logonun dashboard ve portal sayfalarında görünmesi için geçerli bir resim linki girin.</p>
                </div>

                {logoUrl && (
                    <div className="p-4 border rounded bg-slate-50 flex items-center justify-center">
                        <img src={logoUrl} alt="Logo Önizleme" className="max-h-20 object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    </div>
                )}
            </div>

            <Button onClick={handleSave} disabled={isPending}>
                {isPending ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
            </Button>
        </div>
    );
}
