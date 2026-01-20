'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
    PencilLine,
    User as UserIcon,
    Layers,
    ClipboardList,
    Plus,
    BookOpen
} from 'lucide-react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { DeleteButton } from '@/components/admin/delete-button';
import { SearchFilter } from '@/components/ui/search-filter';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';
import { BulkActions, useSelection } from '@/components/ui/bulk-actions';
import { bulkDeleteAssessments } from '@/lib/actions/assessment';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Assessment {
    id: string;
    title: string;
    titleKey: string;
    type: string;
    creatorName: string;
    defaultLang: string;
    createdAt: Date;
    questionCount: number;
    assignmentCount: number;
}

interface AssessmentsClientProps {
    initialData: Assessment[];
}

export function AssessmentsClient({ initialData }: AssessmentsClientProps) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});

    // Filter and Search Logic
    const filteredData = useMemo(() => {
        return initialData.filter(item => {
            const matchesSearch = searchQuery === '' ||
                item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.titleKey.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesType = !filters.type || item.type === filters.type;

            return matchesSearch && matchesType;
        });
    }, [initialData, searchQuery, filters]);

    // Pagination Logic
    const totalPages = Math.ceil(filteredData.length / pageSize);
    const paginatedData = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filteredData.slice(start, start + pageSize);
    }, [filteredData, page, pageSize]);

    // Selection
    const { selectedIds, onSelectAll, onSelectItem, isSelected } = useSelection(paginatedData);

    const typeOptions = [
        { value: 'TEST', label: 'Test' },
        { value: 'ENVENTORY', label: 'Envanter' },
        { value: 'SURVEY', label: 'Anket' }
    ];

    return (
        <div className="space-y-4">
            {/* Header Actions */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <SearchFilter
                    placeholder="Test adı veya anahtar kelime ile ara..."
                    onSearch={setSearchQuery}
                    filters={[
                        { key: 'type', label: 'Tip', options: typeOptions }
                    ]}
                    onFilterChange={setFilters}
                />
            </div>

            {/* Bulk Actions */}
            <BulkActions
                items={paginatedData}
                selectedIds={selectedIds}
                onSelectAll={onSelectAll}
                onSelectItem={onSelectItem}
                onBulkDelete={bulkDeleteAssessments}
            />

            {/* Table */}
            <div className="rounded-xl border bg-white shadow-sm overflow-hidden border-slate-200">
                <Table>
                    <TableHeader className="bg-slate-50/50">
                        <TableRow>
                            <TableHead className="w-10">
                                <Checkbox
                                    checked={paginatedData.length > 0 && selectedIds.length === paginatedData.length}
                                    onCheckedChange={(checked: boolean) => onSelectAll(!!checked)}
                                />
                            </TableHead>
                            <TableHead className="font-semibold text-slate-700">Test Bilgileri</TableHead>
                            <TableHead className="font-semibold text-slate-700">İçerik</TableHead>
                            <TableHead className="font-semibold text-slate-700">İstatistik</TableHead>
                            <TableHead className="font-semibold text-slate-700">Oluşturulma</TableHead>
                            <TableHead className="text-right font-semibold text-slate-700">İşlemler</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedData.map((a) => (
                            <TableRow
                                key={a.id}
                                className={`hover:bg-slate-50/50 transition-colors ${isSelected(a.id) ? 'bg-blue-50/30' : ''}`}
                            >
                                <TableCell>
                                    <Checkbox
                                        checked={isSelected(a.id)}
                                        onCheckedChange={(checked: boolean) => onSelectItem(a.id, !!checked)}
                                    />
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col">
                                        <span className="font-bold text-slate-900 leading-tight mb-1">{a.title}</span>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-[10px] py-0 h-4 font-mono bg-slate-50">
                                                {a.titleKey}
                                            </Badge>
                                            <span className="text-[11px] text-slate-400 capitalize">{a.defaultLang}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="secondary" className={`
                                        text-[11px] font-medium
                                        ${a.type === 'TEST' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                            a.type === 'ENVENTORY' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                                                'bg-green-50 text-green-700 border-green-100'}
                                    `}>
                                        {a.type}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center text-xs text-slate-600 gap-1.5">
                                            <Layers className="h-3 w-3 text-slate-400" />
                                            <span>{a.questionCount} Soru</span>
                                        </div>
                                        <div className="flex items-center text-xs text-slate-600 gap-1.5">
                                            <BookOpen className="h-3 w-3 text-slate-400" />
                                            <span>{a.assignmentCount} Atama</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-1">
                                            <UserIcon className="h-3 w-3 text-slate-400" />
                                            {a.creatorName}
                                        </div>
                                        <span className="text-[10px] text-slate-400">
                                            {format(new Date(a.createdAt), 'dd MMMM yyyy', { locale: tr })}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-1">
                                        <Button variant="ghost" size="sm" asChild className="text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                                            <Link href={`/admin/assessments/builder/${a.id}`}>
                                                <PencilLine className="h-4 w-4 mr-2" />
                                                Düzenle
                                            </Link>
                                        </Button>
                                        <DeleteButton id={a.id} type="assessment" />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {paginatedData.length === 0 && (
                    <EmptyState
                        type={searchQuery || Object.keys(filters).length > 0 ? 'generic' : 'assessments'}
                        customTitle={searchQuery ? 'Sonuç bulunamadı' : undefined}
                        customDescription={searchQuery ? `"${searchQuery}" aramasına uygun test bulunmuyor.` : undefined}
                    />
                )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={filteredData.length}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                />
            )}
        </div>
    );
}
