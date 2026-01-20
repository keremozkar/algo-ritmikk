'use client';

import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ExportButtons({ data }: { data: any[] }) {

    const handleExcelExport = () => {
        // Transform data for Excel
        const ws = XLSX.utils.json_to_sheet(data.map(item => ({
            Katılımcı: item.user.fullName,
            Email: item.user.email,
            Şirket: item.assignment.tenant.name,
            Test: item.assignment.assessment.titleKey,
            Tarih: new Date(item.finishedAt).toLocaleDateString(),
            Durum: item.status
        })));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Rapor");
        XLSX.writeFile(wb, "degerlendirme_raporu.xlsx");
    };

    const handlePDFExport = () => {
        const doc = new jsPDF();
        doc.text("Değerlendirme Raporu", 14, 20);

        const tableData = data.map(item => [
            item.user.fullName,
            item.assignment.tenant.name,
            new Date(item.finishedAt).toLocaleDateString(),
            item.status
        ]);

        autoTable(doc, {
            head: [['Katılımcı', 'Şirket', 'Tarih', 'Durum']],
            body: tableData,
            startY: 30,
        });

        doc.save("degerlendirme_raporu.pdf");
    };

    return (
        <div className="flex gap-2">
            <Button variant="outline" onClick={handleExcelExport}>
                <FileDown className="mr-2 h-4 w-4" /> Excel İndir
            </Button>
            <Button variant="outline" onClick={handlePDFExport}>
                <FileDown className="mr-2 h-4 w-4" /> PDF İndir
            </Button>
        </div>
    );
}
