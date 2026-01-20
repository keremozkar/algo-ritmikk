'use client';

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Download, Upload, FileSpreadsheet, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

// Question type for import/export
interface ExcelQuestion {
    rowNum: number;
    text: string;
    type: 'MULTIPLE_CHOICE' | 'LIKERT' | 'OPEN';
    options?: string;
    likertScale?: number;
    likertLabelMin?: string;
    likertLabelMax?: string;
    isValid: boolean;
    errors: string[];
}

// Template column definitions
const TEMPLATE_COLUMNS = [
    { key: 'soru_metni', label: 'Soru Metni', required: true, description: 'Sorunun tam metni' },
    { key: 'soru_tipi', label: 'Soru Tipi', required: true, description: 'COKTAN_SECMELI, LIKERT veya ACIK_UCLU' },
    { key: 'secenekler', label: 'Seçenekler', required: false, description: 'Çoktan seçmeli için virgülle ayrılmış seçenekler (A,B,C,D)' },
    { key: 'likert_olcek', label: 'Likert Ölçek', required: false, description: 'Likert için ölçek sayısı (3, 5, 7 veya 10)' },
    { key: 'likert_min_etiket', label: 'Min Etiket', required: false, description: 'Likert için minimum değer etiketi' },
    { key: 'likert_max_etiket', label: 'Max Etiket', required: false, description: 'Likert için maksimum değer etiketi' },
];

// Example data for template
const EXAMPLE_DATA = [
    {
        soru_metni: 'İş yerinde kendinizi motive hissediyor musunuz?',
        soru_tipi: 'LIKERT',
        secenekler: '',
        likert_olcek: 5,
        likert_min_etiket: 'Hiç Katılmıyorum',
        likert_max_etiket: 'Tamamen Katılıyorum'
    },
    {
        soru_metni: 'Hangi departmanda çalışıyorsunuz?',
        soru_tipi: 'COKTAN_SECMELI',
        secenekler: 'İK,Finans,IT,Pazarlama,Operasyon',
        likert_olcek: '',
        likert_min_etiket: '',
        likert_max_etiket: ''
    },
    {
        soru_metni: 'Şirketimiz hakkında görüşlerinizi paylaşır mısınız?',
        soru_tipi: 'ACIK_UCLU',
        secenekler: '',
        likert_olcek: '',
        likert_min_etiket: '',
        likert_max_etiket: ''
    }
];

interface ExcelImportExportProps {
    assessmentId: string;
    onImport: (questions: ExcelQuestion[]) => void;
    existingQuestions?: any[];
}

export function ExcelImportExport({ assessmentId, onImport, existingQuestions = [] }: ExcelImportExportProps) {
    const [open, setOpen] = useState(false);
    const [importing, setImporting] = useState(false);
    const [parsedQuestions, setParsedQuestions] = useState<ExcelQuestion[]>([]);
    const [parseErrors, setParseErrors] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    // Download template
    const handleDownloadTemplate = () => {
        // Create workbook
        const wb = XLSX.utils.book_new();

        // Instructions sheet
        const instructionsData = [
            ['SORU EKLEME ŞABLONU - KULLANIM KILAVUZU'],
            [''],
            ['1. "Sorular" sayfasına geçin ve soruları doldurun.'],
            ['2. Her soru için "Soru Metni" ve "Soru Tipi" zorunludur.'],
            ['3. Soru tipleri:'],
            ['   - COKTAN_SECMELI: Virgülle ayrılmış seçenekler gerektirir (örn: A,B,C,D)'],
            ['   - LIKERT: Ölçek sayısı (3,5,7,10) ve etiketler opsiyoneldir'],
            ['   - ACIK_UCLU: Ek bilgi gerektirmez'],
            [''],
            ['4. Örnek verileri silip kendi sorularınızı ekleyebilirsiniz.'],
            ['5. Dosyayı kaydedin ve sisteme yükleyin.'],
        ];
        const wsInstructions = XLSX.utils.aoa_to_sheet(instructionsData);
        XLSX.utils.book_append_sheet(wb, wsInstructions, 'Kılavuz');

        // Questions sheet with headers and examples
        const wsQuestions = XLSX.utils.json_to_sheet(EXAMPLE_DATA);
        XLSX.utils.book_append_sheet(wb, wsQuestions, 'Sorular');

        // Column info sheet
        const columnInfoData = [
            ['Sütun Adı', 'Zorunlu', 'Açıklama'],
            ...TEMPLATE_COLUMNS.map(col => [col.label, col.required ? 'Evet' : 'Hayır', col.description])
        ];
        const wsColumnInfo = XLSX.utils.aoa_to_sheet(columnInfoData);
        XLSX.utils.book_append_sheet(wb, wsColumnInfo, 'Alan Bilgileri');

        // Download
        XLSX.writeFile(wb, `soru_sablonu_${assessmentId.slice(0, 8)}.xlsx`);
        toast({ title: 'İndirildi', description: 'Şablon dosyası indirildi.' });
    };

    // Export existing questions
    const handleExportQuestions = () => {
        if (existingQuestions.length === 0) {
            toast({ title: 'Uyarı', description: 'Dışa aktarılacak soru bulunamadı.', variant: 'destructive' });
            return;
        }

        const exportData = existingQuestions.map(q => ({
            soru_metni: q.text,
            soru_tipi: mapTypeToTurkish(q.type),
            secenekler: q.type === 'MULTIPLE_CHOICE' ? q.options : '',
            likert_olcek: q.type === 'LIKERT' ? (q.likertScale || 5) : '',
            likert_min_etiket: q.type === 'LIKERT' ? (q.likertLabelMin || '') : '',
            likert_max_etiket: q.type === 'LIKERT' ? (q.likertLabelMax || '') : ''
        }));

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(exportData);
        XLSX.utils.book_append_sheet(wb, ws, 'Sorular');
        XLSX.writeFile(wb, `sorular_${assessmentId.slice(0, 8)}.xlsx`);
        toast({ title: 'İndirildi', description: 'Sorular Excel dosyası olarak indirildi.' });
    };

    // Handle file upload
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setImporting(true);
        setParseErrors([]);
        setParsedQuestions([]);

        try {
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });

            // Find questions sheet
            const wsName = wb.SheetNames.find(n => n.toLowerCase().includes('soru')) || wb.SheetNames[0];
            const ws = wb.Sheets[wsName];
            const data = XLSX.utils.sheet_to_json(ws);

            if (data.length === 0) {
                setParseErrors(['Dosyada soru bulunamadı.']);
                return;
            }

            // Parse and validate
            const parsed: ExcelQuestion[] = data.map((row: any, idx) => {
                const errors: string[] = [];
                const text = row.soru_metni?.toString().trim() || '';
                const typeRaw = row.soru_tipi?.toString().toUpperCase().trim() || '';

                // Validate text
                if (!text) errors.push('Soru metni boş olamaz');

                // Map and validate type
                const type = mapTypeFromTurkish(typeRaw);
                if (!type) errors.push(`Geçersiz soru tipi: ${typeRaw}`);

                // Type-specific validation
                let options = '';
                let likertScale = 5;
                let likertLabelMin = 'Katılmıyorum';
                let likertLabelMax = 'Katılıyorum';

                if (type === 'MULTIPLE_CHOICE') {
                    options = row.secenekler?.toString().trim() || '';
                    if (!options) errors.push('Çoktan seçmeli sorular için seçenekler gereklidir');
                }

                if (type === 'LIKERT') {
                    const scale = parseInt(row.likert_olcek) || 5;
                    if (![3, 5, 7, 10].includes(scale)) {
                        errors.push('Likert ölçeği 3, 5, 7 veya 10 olmalıdır');
                    } else {
                        likertScale = scale;
                    }
                    likertLabelMin = row.likert_min_etiket?.toString().trim() || 'Katılmıyorum';
                    likertLabelMax = row.likert_max_etiket?.toString().trim() || 'Katılıyorum';
                }

                return {
                    rowNum: idx + 2, // +2 because row 1 is header
                    text,
                    type: type || 'MULTIPLE_CHOICE',
                    options,
                    likertScale,
                    likertLabelMin,
                    likertLabelMax,
                    isValid: errors.length === 0,
                    errors
                };
            });

            setParsedQuestions(parsed);

            const invalidCount = parsed.filter(q => !q.isValid).length;
            if (invalidCount > 0) {
                setParseErrors([`${invalidCount} soruda hata bulundu. Lütfen düzeltin.`]);
            }

        } catch (error) {
            console.error('Parse error:', error);
            setParseErrors(['Dosya okunamadı. Lütfen geçerli bir Excel dosyası yükleyin.']);
        } finally {
            setImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Confirm import
    const handleConfirmImport = () => {
        const validQuestions = parsedQuestions.filter(q => q.isValid);
        if (validQuestions.length === 0) {
            toast({ title: 'Hata', description: 'İçe aktarılacak geçerli soru bulunamadı.', variant: 'destructive' });
            return;
        }

        onImport(validQuestions);
        setParsedQuestions([]);
        setOpen(false);
        toast({
            title: 'Başarılı',
            description: `${validQuestions.length} soru içe aktarıldı.`
        });
    };

    const validCount = parsedQuestions.filter(q => q.isValid).length;
    const invalidCount = parsedQuestions.filter(q => !q.isValid).length;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Excel İşlemleri
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Excel ile Soru İçe/Dışa Aktarma</DialogTitle>
                    <DialogDescription>
                        Soruları toplu olarak Excel dosyasından içe aktarın veya mevcut soruları dışa aktarın.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 md:grid-cols-3 my-4">
                    {/* Download Template */}
                    <Card className="cursor-pointer hover:border-blue-300 transition-colors" onClick={handleDownloadTemplate}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Download className="h-5 w-5 text-blue-600" />
                                Şablon İndir
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-slate-500">
                                Soru ekleme şablonunu indirin ve doldurun.
                            </p>
                        </CardContent>
                    </Card>

                    {/* Upload File */}
                    <Card
                        className="cursor-pointer hover:border-green-300 transition-colors relative"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Upload className="h-5 w-5 text-green-600" />
                                Dosya Yükle
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-slate-500">
                                Doldurduğunuz Excel dosyasını yükleyin.
                            </p>
                        </CardContent>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                    </Card>

                    {/* Export Existing */}
                    <Card
                        className={`cursor-pointer hover:border-purple-300 transition-colors ${existingQuestions.length === 0 ? 'opacity-50' : ''}`}
                        onClick={existingQuestions.length > 0 ? handleExportQuestions : undefined}
                    >
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <FileSpreadsheet className="h-5 w-5 text-purple-600" />
                                Soruları Dışa Aktar
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-slate-500">
                                {existingQuestions.length} mevcut soruyu Excel'e aktar.
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Loading */}
                {importing && (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                        <span className="ml-3 text-slate-600">Dosya işleniyor...</span>
                    </div>
                )}

                {/* Parse Errors */}
                {parseErrors.length > 0 && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-2 text-red-700 mb-2">
                            <AlertCircle className="h-5 w-5" />
                            <span className="font-medium">Hatalar</span>
                        </div>
                        <ul className="list-disc list-inside text-sm text-red-600">
                            {parseErrors.map((err, idx) => (
                                <li key={idx}>{err}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Parsed Results */}
                {parsedQuestions.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Badge variant="secondary" className="bg-green-100 text-green-700">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    {validCount} Geçerli
                                </Badge>
                                {invalidCount > 0 && (
                                    <Badge variant="secondary" className="bg-red-100 text-red-700">
                                        <AlertCircle className="h-3 w-3 mr-1" />
                                        {invalidCount} Hatalı
                                    </Badge>
                                )}
                            </div>
                            <Button
                                onClick={handleConfirmImport}
                                disabled={validCount === 0}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                {validCount} Soruyu İçe Aktar
                            </Button>
                        </div>

                        <div className="border rounded-lg overflow-hidden max-h-[300px] overflow-y-auto">
                            <Table>
                                <TableHeader className="bg-slate-50 sticky top-0">
                                    <TableRow>
                                        <TableHead className="w-12">Satır</TableHead>
                                        <TableHead>Soru Metni</TableHead>
                                        <TableHead className="w-32">Tip</TableHead>
                                        <TableHead className="w-24">Durum</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {parsedQuestions.map((q, idx) => (
                                        <TableRow key={idx} className={q.isValid ? '' : 'bg-red-50'}>
                                            <TableCell className="font-mono text-xs">{q.rowNum}</TableCell>
                                            <TableCell className="max-w-[300px] truncate" title={q.text}>
                                                {q.text || <span className="text-red-500 italic">Boş</span>}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {mapTypeToTurkish(q.type)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {q.isValid ? (
                                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                                ) : (
                                                    <div className="flex items-center gap-1" title={q.errors.join(', ')}>
                                                        <AlertCircle className="h-4 w-4 text-red-600" />
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

// Helper functions
function mapTypeFromTurkish(type: string): 'MULTIPLE_CHOICE' | 'LIKERT' | 'OPEN' | null {
    const mapping: Record<string, 'MULTIPLE_CHOICE' | 'LIKERT' | 'OPEN'> = {
        'COKTAN_SECMELI': 'MULTIPLE_CHOICE',
        'ÇOKTAN_SEÇMELİ': 'MULTIPLE_CHOICE',
        'MULTIPLE_CHOICE': 'MULTIPLE_CHOICE',
        'LIKERT': 'LIKERT',
        'ACIK_UCLU': 'OPEN',
        'AÇIK_UÇLU': 'OPEN',
        'OPEN': 'OPEN'
    };
    return mapping[type] || null;
}

function mapTypeToTurkish(type: string): string {
    const mapping: Record<string, string> = {
        'MULTIPLE_CHOICE': 'COKTAN_SECMELI',
        'LIKERT': 'LIKERT',
        'OPEN': 'ACIK_UCLU'
    };
    return mapping[type] || type;
}
