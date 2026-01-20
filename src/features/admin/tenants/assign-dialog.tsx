'use client';

import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { assignAssessment, getAssessmentsList } from '@/lib/actions/assignment';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export function AssignAssessmentDialog({ tenantId, tenantName }: { tenantId: string, tenantName: string }) {
    const [open, setOpen] = useState(false);
    const [assessments, setAssessments] = useState<{ id: string, title: string }[]>([]);
    const [selectedId, setSelectedId] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        if (open) {
            getAssessmentsList().then(setAssessments);
        }
    }, [open]);

    const handleAssign = async () => {
        if (!selectedId) return;
        setLoading(true);
        try {
            const res = await assignAssessment(tenantId, selectedId);
            if (res.success) {
                toast({ title: 'Başarılı', description: res.message });
                setOpen(false);
                setSelectedId('');
                router.refresh();
            } else {
                toast({ title: 'Hata', description: res.message, variant: 'destructive' });
            }
        } catch (error) {
            toast({ title: 'Hata', description: 'Atama yapılırken bir sorun oluştu.', variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-2 border-dashed hover:border-blue-400 hover:text-blue-600">
                    <Plus className="h-4 w-4" /> Atama Yap
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{tenantName} - Test Atama</DialogTitle>
                    <DialogDescription>
                        Bu şirketin portalında görünmesini istediğiniz testi seçin.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <Select value={selectedId} onValueChange={setSelectedId}>
                        <SelectTrigger>
                            <SelectValue placeholder="Bir test seçin..." />
                        </SelectTrigger>
                        <SelectContent>
                            {assessments.map((a) => (
                                <SelectItem key={a.id} value={a.id}>
                                    {a.title}
                                </SelectItem>
                            ))}
                            {assessments.length === 0 && (
                                <div className="p-2 text-sm text-center text-slate-500">Kayıtlı test bulunamadı.</div>
                            )}
                        </SelectContent>
                    </Select>
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => setOpen(false)}>İptal</Button>
                    <Button onClick={handleAssign} disabled={!selectedId || loading}>
                        {loading ? 'Atanıyor...' : 'Onayla ve Ata'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
