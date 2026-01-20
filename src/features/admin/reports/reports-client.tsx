'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, FileText, Search, FilterX, Eye, User, Building2, BookOpen, Calendar, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { bulkDeleteSessions } from '@/lib/actions/report';
import { BulkActions, useSelection } from '@/components/ui/bulk-actions';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { SearchFilter } from '@/components/ui/search-filter';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/empty-state';

type ReportData = {
    id: string;
    userName: string;
    userEmail: string | null;
    tenantName: string;
    tenantId: string;
    assessmentTitle: string;
    assessmentId: string;
    finishedAt: string | null;
    answers: { questionId: string, questionText: string, answer: string }[];
};

export function ReportsClient({
    initialData,
    filterOptions
}: {
    initialData: ReportData[],
    filterOptions: { tenants: any[], assessments: any[] }
}) {
    const router = useRouter();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});
    const [selectedReport, setSelectedReport] = useState<ReportData | null>(null);

    const filteredData = useMemo(() => {
        return initialData.filter(item => {
            const matchesSearch = searchQuery === '' ||
                item.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

            const matchesTenant = !filters.tenantId || item.tenantId === filters.tenantId;
            const matchesAssessment = !filters.assessmentId || item.assessmentId === filters.assessmentId;

            return matchesSearch && matchesTenant && matchesAssessment;
        });
    }, [initialData, searchQuery, filters]);

    // Bulk selection
    const { selectedIds, onSelectAll, onSelectItem, isSelected, clearSelection } = useSelection(filteredData);

    // Pagination Logic
    const totalPages = Math.ceil(filteredData.length / pageSize);
    const paginatedData = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filteredData.slice(start, start + pageSize);
    }, [filteredData, page, pageSize]);

    const exportToExcel = () => {
        const exportData = filteredData.map(item => ({
            'Katılımcı': item.userName,
            'E-posta': item.userEmail,
            'Şirket': item.tenantName,
            'Test': item.assessmentTitle,
            'Tarih': item.finishedAt ? format(new Date(item.finishedAt), 'dd.MM.yyyy HH:mm') : '-',
            ...Object.fromEntries(item.answers.map(a => [a.questionText, a.answer]))
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Raporlar");
        XLSX.writeFile(wb, `edu-core-rapor-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    };

    const exportToPDF = (item?: ReportData) => {
        const doc = new jsPDF();
        doc.setFont("helvetica", "bold");
        doc.text("EduCore Degerlendirme Raporu", 14, 15);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");

        if (item) {
            doc.text(`Katılımcı: ${item.userName}`, 14, 25);
            doc.text(`E-posta: ${item.userEmail || '-'}`, 14, 30);
            doc.text(`Şirket: ${item.tenantName}`, 14, 35);
            doc.text(`Test: ${item.assessmentTitle}`, 14, 40);
            doc.text(`Tarih: ${item.finishedAt ? format(new Date(item.finishedAt), 'dd.MM.yyyy HH:mm') : '-'}`, 14, 45);

            autoTable(doc, {
                startY: 55,
                head: [['Soru', 'Cevap']],
                body: item.answers.map(a => [a.questionText, a.answer || '-']),
                theme: 'striped',
                headStyles: { fillColor: [37, 99, 235] }
            });

            doc.save(`rapor-${item.userName.replace(/\s+/g, '-')}.pdf`);
        } else {
            doc.text(`Tarih: ${format(new Date(), 'dd.MM.yyyy')}`, 14, 25);
            autoTable(doc, {
                startY: 40,
                head: [['Katılımcı', 'Şirket', 'Test', 'Tarih']],
                body: filteredData.map(i => [
                    i.userName,
                    i.tenantName,
                    i.assessmentTitle,
                    i.finishedAt ? format(new Date(i.finishedAt), 'dd.MM.yyyy') : '-'
                ]),
                theme: 'striped',
                headStyles: { fillColor: [37, 99, 235] }
            });
            doc.save('edu-core-ozet-rapor.pdf');
        }
    };

    const handleBulkDelete = async (ids: string[]) => {
        const result = await bulkDeleteSessions(ids);
        if (result.success) {
            clearSelection();
            router.refresh();
        }
        return result;
    };

    return (
        <div className="space-y-4">
            {/* Header Actions */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <SearchFilter
                    placeholder="İsim veya e-posta ile ara..."
                    onSearch={setSearchQuery}
                    filters={[
                        {
                            key: 'tenantId',
                            label: 'Şirket',
                            options: filterOptions.tenants.map(t => ({ value: t.id, label: t.name }))
                        },
                        {
                            key: 'assessmentId',
                            label: 'Test',
                            options: filterOptions.assessments.map(a => ({ value: a.id, label: a.title }))
                        }
                    ]}
                    onFilterChange={setFilters}
                />
                <div className="flex gap-2">
                    <Button onClick={exportToExcel} className="bg-green-600 hover:bg-green-700 text-white shadow-sm border-0">
                        <Download className="mr-2 h-4 w-4" /> Excel Aktar
                    </Button>
                    <Button onClick={() => exportToPDF()} className="bg-slate-900 hover:bg-slate-800 text-white shadow-sm border-0">
                        <FileText className="mr-2 h-4 w-4" /> Özet PDF
                    </Button>
                </div>
            </div>

            {/* Bulk Actions */}
            <BulkActions
                items={filteredData}
                selectedIds={selectedIds}
                onSelectAll={onSelectAll}
                onSelectItem={onSelectItem}
                onBulkDelete={handleBulkDelete}
            />

            {/* Table */}
            <div className="rounded-xl border bg-white shadow-sm overflow-hidden border-slate-200">
                <Table>
                    <TableHeader className="bg-slate-50/50">
                        <TableRow>
                            <TableHead className="w-12"></TableHead>
                            <TableHead className="font-semibold text-slate-700">Katılımcı</TableHead>
                            <TableHead className="font-semibold text-slate-700">Şirket & Test</TableHead>
                            <TableHead className="font-semibold text-slate-700 text-center">İlerleme</TableHead>
                            <TableHead className="font-semibold text-slate-700">Tarih</TableHead>
                            <TableHead className="text-right font-semibold text-slate-700">İşlemler</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedData.map((item) => (
                            <TableRow key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                <TableCell>
                                    <Checkbox
                                        checked={isSelected(item.id)}
                                        onCheckedChange={(checked) => onSelectItem(item.id, checked as boolean)}
                                    />
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center font-bold text-blue-600 text-xs shadow-inner">
                                            {item.userName.charAt(0)}
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-slate-900 leading-tight">{item.userName}</span>
                                            <span className="text-[11px] text-slate-400">{item.userEmail || '-'}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center text-xs text-slate-600 gap-1.5">
                                            <Building2 className="h-3 w-3 text-slate-400" />
                                            <span>{item.tenantName}</span>
                                        </div>
                                        <div className="flex items-center text-xs text-blue-600 font-medium gap-1.5">
                                            <BookOpen className="h-3 w-3 text-blue-400" />
                                            <span>{item.assessmentTitle}</span>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-center">
                                    <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100 py-0 h-5 text-[10px] uppercase tracking-wider">TAMAMLANDI</Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center text-xs text-slate-500 gap-1.5">
                                            <Calendar className="h-3 w-3 text-slate-400" />
                                            <span>{item.finishedAt ? format(new Date(item.finishedAt), 'dd MMM yyyy', { locale: tr }) : '-'}</span>
                                        </div>
                                        <span className="text-[10px] text-slate-400 ml-4.5">
                                            {item.finishedAt ? format(new Date(item.finishedAt), 'HH:mm') : ''}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-1">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                            onClick={() => setSelectedReport(item)}
                                        >
                                            <Eye className="h-4 w-4 mr-2" /> İncele
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                                            onClick={() => exportToPDF(item)}
                                        >
                                            <FileText className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                {paginatedData.length === 0 && (
                    <EmptyState
                        type={searchQuery || Object.keys(filters).length > 0 ? 'generic' : 'reports'}
                        customTitle={searchQuery ? 'Sonuç bulunamadı' : undefined}
                        customDescription={searchQuery ? `"${searchQuery}" aramasına uygun rapor bulunmuyor.` : undefined}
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

            {/* Detail Dialog */}
            <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 border-0 glass overflow-y-auto">
                    {selectedReport && (
                        <>
                            <DialogHeader className="p-6 bg-slate-900 text-white relative">
                                <div className="absolute top-0 right-0 p-8 opacity-10">
                                    <FileText size={120} />
                                </div>
                                <div className="flex items-center gap-4 relative z-10">
                                    <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center font-bold text-white text-xl shadow-lg">
                                        {selectedReport.userName.charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <Badge variant="outline" className="text-white/60 border-white/20 mb-1">OTURUM RAPORU</Badge>
                                        <DialogTitle className="text-2xl font-black">{selectedReport.userName}</DialogTitle>
                                        <div className="flex items-center gap-3 text-white/60 text-xs mt-1 font-medium">
                                            <span className="flex items-center gap-1"><Building2 size={12} /> {selectedReport.tenantName}</span>
                                            <span className="flex items-center gap-1"><BookOpen size={12} /> {selectedReport.assessmentTitle}</span>
                                            <span className="flex items-center gap-1"><Calendar size={12} /> {selectedReport.finishedAt ? format(new Date(selectedReport.finishedAt), 'dd.MM.yyyy HH:mm') : '-'}</span>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => exportToPDF(selectedReport)}
                                        className="bg-red-600 hover:bg-red-700 shadow-xl border-0"
                                    >
                                        <FileText className="mr-2 h-4 w-4" /> PDF İndir
                                    </Button>
                                </div>
                            </DialogHeader>
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 subtle-grid">
                                {selectedReport.answers.map((a, idx) => (
                                    <div key={idx} className="premium-card p-4 group">
                                        <div className="flex gap-4">
                                            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-black text-slate-400 text-xs group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                                {idx + 1}
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="font-bold text-slate-700 leading-tight mb-3 group-hover:text-slate-900">{a.questionText}</h4>
                                                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100/50 flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                                                    <span className="font-bold text-blue-700">{a.answer || '-'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
