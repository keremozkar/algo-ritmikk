'use client';

import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Trash2, MoreHorizontal, Loader2 } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';

interface BulkActionsProps<T extends { id: string }> {
    items: T[];
    selectedIds: string[];
    onSelectAll: (checked: boolean) => void;
    onSelectItem: (id: string, checked: boolean) => void;
    onBulkDelete?: (ids: string[]) => Promise<{ success: boolean; message?: string }>;
    onBulkAction?: (action: string, ids: string[]) => Promise<{ success: boolean; message?: string }>;
    customActions?: {
        key: string;
        label: string;
        icon?: React.ReactNode;
        variant?: 'default' | 'destructive';
    }[];
}

// #13: Bulk Operations Component
export function BulkActions<T extends { id: string }>({
    items,
    selectedIds,
    onSelectAll,
    onSelectItem,
    onBulkDelete,
    onBulkAction,
    customActions = []
}: BulkActionsProps<T>) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const { toast } = useToast();

    const allSelected = items.length > 0 && selectedIds.length === items.length;
    const someSelected = selectedIds.length > 0 && selectedIds.length < items.length;

    const handleBulkDelete = async () => {
        if (!onBulkDelete) return;

        setIsDeleting(true);
        try {
            const result = await onBulkDelete(selectedIds);
            if (result.success) {
                toast({ title: 'Silindi', description: result.message || 'Seçili öğeler silindi.' });
                onSelectAll(false);
            } else {
                toast({ title: 'Hata', description: result.message, variant: 'destructive' });
            }
        } catch (error) {
            toast({ title: 'Hata', description: 'İşlem sırasında hata oluştu.', variant: 'destructive' });
        } finally {
            setIsDeleting(false);
            setShowDeleteDialog(false);
        }
    };

    const handleCustomAction = async (actionKey: string) => {
        if (!onBulkAction) return;

        const result = await onBulkAction(actionKey, selectedIds);
        if (result.success) {
            toast({ title: 'Başarılı', description: result.message });
            onSelectAll(false);
        } else {
            toast({ title: 'Hata', description: result.message, variant: 'destructive' });
        }
    };

    if (selectedIds.length === 0) {
        return null;
    }

    return (
        <>
            <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                <Checkbox
                    checked={allSelected}
                    // @ts-ignore - indeterminate is valid
                    indeterminate={someSelected}
                    onCheckedChange={onSelectAll}
                />
                <span className="text-sm font-medium text-blue-900">
                    {selectedIds.length} öğe seçildi
                </span>
                <div className="flex-1" />

                {onBulkDelete && (
                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setShowDeleteDialog(true)}
                        disabled={isDeleting}
                    >
                        {isDeleting ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                            <Trash2 className="h-4 w-4 mr-2" />
                        )}
                        Seçilenleri Sil
                    </Button>
                )}

                {customActions.length > 0 && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                                <MoreHorizontal className="h-4 w-4 mr-2" />
                                Diğer İşlemler
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            {customActions.map(action => (
                                <DropdownMenuItem
                                    key={action.key}
                                    onClick={() => handleCustomAction(action.key)}
                                    className={action.variant === 'destructive' ? 'text-red-600' : ''}
                                >
                                    {action.icon}
                                    {action.label}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}

                <Button variant="ghost" size="sm" onClick={() => onSelectAll(false)}>
                    Seçimi Temizle
                </Button>
            </div>

            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Toplu Silme İşlemi</AlertDialogTitle>
                        <AlertDialogDescription>
                            {selectedIds.length} öğeyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Vazgeç</AlertDialogCancel>
                        <Button
                            variant="destructive"
                            onClick={handleBulkDelete}
                            disabled={isDeleting}
                        >
                            {isDeleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                            Evet, Sil
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

// Selection hook for easier state management
export function useSelection<T extends { id: string }>(items: T[]) {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const onSelectAll = (checked: boolean) => {
        setSelectedIds(checked ? items.map(i => i.id) : []);
    };

    const onSelectItem = (id: string, checked: boolean) => {
        setSelectedIds(prev =>
            checked
                ? [...prev, id]
                : prev.filter(i => i !== id)
        );
    };

    const isSelected = (id: string) => selectedIds.includes(id);

    const clearSelection = () => setSelectedIds([]);

    return {
        selectedIds,
        onSelectAll,
        onSelectItem,
        isSelected,
        clearSelection
    };
}
