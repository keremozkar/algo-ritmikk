'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { importQuestionsFromExcel } from '@/lib/actions/import';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export function ImportQuestionsDialog({ assessmentId }: { assessmentId: string }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
            toast({
                title: 'Hata',
                description: 'Lütfen geçerli bir Excel dosyası seçin (.xlsx veya .xls)',
                variant: 'destructive'
            });
            return;
        }

        setIsImporting(true);

        try {
            // Read file as ArrayBuffer
            const arrayBuffer = await file.arrayBuffer();

            // Call server action
            const result = await importQuestionsFromExcel(assessmentId, arrayBuffer);

            if (result.success) {
                toast({
                    title: 'Başarılı',
                    description: result.message
                });

                if (result.errors && result.errors.length > 0) {
                    console.warn('Import warnings:', result.errors);
                    toast({
                        title: 'Uyarılar',
                        description: `${result.errors.length} satırda sorun var. Console'u kontrol edin.`,
                        variant: 'default'
                    });
                }

                setIsOpen(false);
                router.refresh();
            } else {
                toast({
                    title: 'Hata',
                    description: result.message,
                    variant: 'destructive'
                });

                if (result.errors) {
                    console.error('Import errors:', result.errors);
                }
            }
        } catch (error) {
            console.error('File upload error:', error);
            toast({
                title: 'Hata',
                description: 'Dosya yüklenirken hata oluştu.',
                variant: 'destructive'
            });
        } finally {
            setIsImporting(false);
            // Reset input
            event.target.value = '';
        }
    };

    const downloadTemplate = () => {
        const sampleData = [
            {
                'Soru Metni': 'Yazılım geliştirici misiniz?',
                'Tip': 'MULTIPLE_CHOICE',
                'Seçenekler': '[{"label":"Evet"},{"label":"Hayır"}]',
                'Zorunlu': 'true'
            },
            {
                'Soru Metni': 'Deneyim seviyeniz nedir?',
                'Tip': 'LIKERT',
                'Seçenekler': '{"scale":5,"labelMin":"Başlangıç","labelMax":"Uzman"}',
                'Zorunlu': 'true'
            },
            {
                'Soru Metni': 'Görüşlerinizi paylaşın',
                'Tip': 'OPEN',
                'Seçenekler': '',
                'Zorunlu': 'false'
            }
        ];

        const ws = XLSX.utils.json_to_sheet(sampleData);

        // Set column widths
        ws['!cols'] = [
            { wch: 50 }, // Soru Metni
            { wch: 20 }, // Tip
            { wch: 50 }, // Seçenekler
            { wch: 10 }  // Zorunlu
        ];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sorular');

        XLSX.writeFile(wb, 'soru-sablonu.xlsx');

        toast({
            title: 'Şablon İndirildi',
            description: 'Örnek Excel şablonu indirildi.'
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <Upload className="h-4 w-4" />
                    Excel'den İçe Aktar
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Excel'den Soru İçe Aktar</DialogTitle>
                    <DialogDescription>
                        Excel dosyanızdan toplu olarak soru ekleyin. Önce şablonu indirip doldurun.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Download Template */}
                    <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <FileSpreadsheet className="h-8 w-8 text-blue-600" />
                        <div className="flex-1">
                            <h4 className="font-semibold text-sm text-blue-900">1. Şablonu İndir</h4>
                            <p className="text-xs text-blue-700">Örnek formatı görmek için şablonu indirin</p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={downloadTemplate}
                            className="gap-2"
                        >
                            <Download className="h-4 w-4" />
                            İndir
                        </Button>
                    </div>

                    {/* Upload File */}
                    <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg border border-green-200">
                        <Upload className="h-8 w-8 text-green-600" />
                        <div className="flex-1">
                            <h4 className="font-semibold text-sm text-green-900">2. Dosyayı Yükle</h4>
                            <p className="text-xs text-green-700">Doldurduğunuz Excel dosyasını seçin</p>
                        </div>
                        <div className="relative">
                            <input
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={handleFileUpload}
                                disabled={isImporting}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                            />
                            <Button
                                variant="default"
                                size="sm"
                                disabled={isImporting}
                                className="gap-2 bg-green-600 hover:bg-green-700"
                            >
                                {isImporting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Yükleniyor...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="h-4 w-4" />
                                        Dosya Seç
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* Format Info */}
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <h4 className="font-semibold text-sm mb-2">Excel Formatı:</h4>
                        <ul className="text-xs space-y-1 text-slate-600">
                            <li>• <strong>Soru Metni:</strong> Sorunun metni (zorunlu)</li>
                            <li>• <strong>Tip:</strong> MULTIPLE_CHOICE, LIKERT veya OPEN (zorunlu)</li>
                            <li>• <strong>Seçenekler:</strong> JSON formatında seçenekler (opsiyonel)</li>
                            <li>• <strong>Zorunlu:</strong> true veya false (varsayılan: true)</li>
                        </ul>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
