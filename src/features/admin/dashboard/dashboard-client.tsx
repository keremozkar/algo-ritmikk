'use client';

import { Button } from '@/components/ui/button';
import { Copy, ExternalLink, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

interface DashboardClientProps {
    portalUrl: string;
}

export function DashboardClient({ portalUrl }: DashboardClientProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(portalUrl);
        setCopied(true);
        toast.success('Link kopyalandı.');
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex items-center gap-3 w-full md:w-auto bg-white/10 p-2 rounded-xl backdrop-blur-sm border border-white/10">
            <code className="hidden md:block text-sm font-mono bg-black/20 px-3 py-1.5 rounded-lg text-blue-100 min-w-[300px] truncate border border-white/5">
                {portalUrl}
            </code>
            <Button
                size="sm"
                variant="secondary"
                onClick={handleCopy}
                className="bg-white/90 text-blue-900 hover:bg-white font-bold shadow-lg"
            >
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                {copied ? 'Kopyalandı' : 'Kopyala'}
            </Button>
            <Button
                size="icon"
                variant="ghost"
                className="text-white hover:bg-white/10"
                onClick={() => window.open(portalUrl, '_blank')}
            >
                <ExternalLink className="w-4 h-4" />
            </Button>
        </div>
    );
}
