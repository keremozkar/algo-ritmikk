'use client';

import { useState } from 'react';
import { removeAssignment } from '@/lib/actions/assignment';
import { X, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export function RemoveAssignmentButton({ assignmentId }: { assignmentId: string }) {
    const [isPending, setIsPending] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleRemove = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!confirm('Bu testi şirketten kaldırmak istediğinize emin misiniz?')) return;

        setIsPending(true);
        try {
            const result = await removeAssignment(assignmentId);
            if (result.success) {
                toast({ title: 'Kaldırıldı', description: 'Test şirketten başarıyla kaldırıldı.' });
                router.refresh();
            } else {
                toast({ title: 'Hata', description: 'Kaldırılamadı.', variant: 'destructive' });
            }
        } catch (error) {
            toast({ title: 'Hata', description: 'Bir hata oluştu.', variant: 'destructive' });
        } finally {
            setIsPending(false);
        }
    };

    return (
        <button
            onClick={handleRemove}
            disabled={isPending}
            className="ml-1 p-0.5 hover:bg-blue-200 rounded-full transition-colors text-blue-600"
            title="SİL"
        >
            {isPending ? <Loader2 size={10} className="animate-spin" /> : <X size={10} />}
        </button>
    );
}
