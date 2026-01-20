'use client';

import { useState, useMemo } from 'react';
import {
    Building2,
    Users,
    BookOpen,
    Copy,
    Trash2,
    MoreVertical,
    CheckCircle2,
    XCircle,
    Calendar,
    Search,
    ExternalLink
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
import { bulkDeleteTenants } from '@/lib/actions/tenant';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import CopyPortalLinkButton from '@/features/admin/tenants/copy-link-button';
import { AssignAssessmentDialog } from '@/features/admin/tenants/assign-dialog';
import { RemoveAssignmentButton } from '@/features/admin/tenants/remove-assignment-button';

interface Tenant {
    id: string;
    name: string;
    code: string;
    status: string;
    createdAt: Date;
    _count: {
        users: number;
        assignments: number;
    };
    assignments: {
        id: string;
        assessment: {
            titleKey: string;
        };
    }[];
}

interface TenantsClientProps {
    initialData: Tenant[];
    titleMap: Record<string, string>;
}

export function TenantsClient({ initialData, titleMap }: TenantsClientProps) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});

    // Filter and Search Logic
    const filteredData = useMemo(() => {
        return initialData.filter(item => {
            const matchesSearch = searchQuery === '' ||
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.code.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesStatus = !filters.status || item.status === filters.status;

            return matchesSearch && matchesStatus;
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

    const statusOptions = [
        { value: 'ACTIVE', label: 'Aktif' },
        { value: 'PASSIVE', label: 'Pasif' }
    ];

    return (
        <div className="space-y-4">
            {/* Header Actions */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <SearchFilter
                    placeholder="Şirket adı veya kodu ile ara..."
                    onSearch={setSearchQuery}
                    filters={[
                        { key: 'status', label: 'Durum', options: statusOptions }
                    ]}
                    onFilterChange={setFilters}
                />
            </div>

            {/* Bulk Actions */}
            <BulkActions
                items={paginatedData}
                selectedIds={selectedIds}
                onSelectAll={(checked: boolean) => onSelectAll(checked)}
                onSelectItem={(id: string, checked: boolean) => onSelectItem(id, checked)}
                onBulkDelete={bulkDeleteTenants}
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
                            <TableHead className="font-semibold text-slate-700">Şirket Bilgileri</TableHead>
                            <TableHead className="font-semibold text-slate-700">Atanan Testler</TableHead>
                            <TableHead className="font-semibold text-slate-700">Kullanıcı & Tarih</TableHead>
                            <TableHead className="text-right font-semibold text-slate-700">İşlemler</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedData.map((tenant) => (
                            <TableRow
                                key={tenant.id}
                                className={`hover:bg-slate-50/50 transition-colors ${isSelected(tenant.id) ? 'bg-blue-50/30' : ''}`}
                            >
                                <TableCell>
                                    <Checkbox
                                        checked={isSelected(tenant.id)}
                                        onCheckedChange={(checked: boolean) => onSelectItem(tenant.id, !!checked)}
                                    />
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-900 leading-tight">{tenant.name}</span>
                                            {tenant.status === 'ACTIVE' ? (
                                                <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 py-0 h-4 text-[9px] uppercase tracking-wider">Aktif</Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-slate-400 py-0 h-4 text-[9px] uppercase tracking-wider">Pasif</Badge>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 mt-1">
                                            <Badge variant="outline" className="text-[10px] py-0 h-4 font-mono bg-slate-50 text-slate-500 border-slate-200">
                                                {tenant.code}
                                            </Badge>
                                            <div className="flex items-center gap-1 text-[11px] text-slate-400">
                                                <Users className="h-3 w-3" />
                                                <span>{tenant._count.users} Kullanıcı</span>
                                            </div>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1.5 items-center max-w-[400px]">
                                        {tenant.assignments.map(a => (
                                            <Badge key={a.id} variant="secondary" className="group/badge bg-white hover:bg-slate-50 text-slate-600 border-slate-200 flex items-center gap-1 py-1 px-2 pr-1 transition-all">
                                                <BookOpen className="w-3 h-3 text-blue-500" />
                                                <span className="text-[11px] font-medium">{titleMap[a.assessment.titleKey] || a.assessment.titleKey}</span>
                                                <RemoveAssignmentButton assignmentId={a.id} />
                                            </Badge>
                                        ))}
                                        <AssignAssessmentDialog tenantId={tenant.id} tenantName={tenant.name} />
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center text-xs text-slate-500 gap-1.5">
                                            <Calendar className="h-3 w-3 text-slate-400" />
                                            <span>{format(new Date(tenant.createdAt), 'dd MMM yyyy', { locale: tr })}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-1">
                                        <CopyPortalLinkButton tenantCode={tenant.code} />
                                        <DeleteButton id={tenant.id} type="tenant" />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {paginatedData.length === 0 && (
                    <EmptyState
                        type={searchQuery || Object.keys(filters).length > 0 ? 'generic' : 'tenants'}
                        customTitle={searchQuery ? 'Sonuç bulunamadı' : undefined}
                        customDescription={searchQuery ? `"${searchQuery}" aramasına uygun şirket bulunmuyor.` : undefined}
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
