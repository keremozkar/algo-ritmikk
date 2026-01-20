'use client';

import { Button } from '@/components/ui/button';
import { Link, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function CopyPortalLinkButton({ tenantCode }: { tenantCode: string }) {
    const [copied, setCopied] = useState(false);
    const { toast } = useToast();

    const handleCopy = () => {
        const url = `${window.location.origin}/portal/${tenantCode}`;
        navigator.clipboard.writeText(url);
        setCopied(true);
        toast({
            title: 'Kopyalandı',
            description: 'Şirket giriş linki panoya kopyalandı.',
        });
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="text-slate-500 hover:text-blue-600 h-8 gap-2"
        >
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Link className="h-4 w-4" />}
            {copied ? 'Kopyalandı' : 'Link Kopyala'}
        </Button>
    );
}
