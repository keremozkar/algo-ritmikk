'use server';

import prisma from '@/lib/prisma';
import * as XLSX from 'xlsx';

type ImportedQuestion = {
    text: string;
    type: 'MULTIPLE_CHOICE' | 'LIKERT' | 'OPEN';
    optionsConfig?: string;
    required?: boolean;
};

export async function importQuestionsFromExcel(
    assessmentId: string,
    fileBuffer: ArrayBuffer
) {
    try {
        // Parse Excel file
        const workbook = XLSX.read(fileBuffer, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json<any>(firstSheet);

        if (data.length === 0) {
            return { success: false, message: 'Excel dosyası boş.' };
        }

        // Validate assessment exists
        const assessment = await prisma.assessment.findUnique({
            where: { id: assessmentId }
        });

        if (!assessment) {
            return { success: false, message: 'Test bulunamadı.' };
        }

        // Get current max order
        const maxOrderQuestion = await prisma.question.findFirst({
            where: { assessmentId },
            orderBy: { order: 'desc' }
        });
        let currentOrder = maxOrderQuestion ? maxOrderQuestion.order + 1 : 0;

        const importedQuestions: ImportedQuestion[] = [];
        const errors: string[] = [];

        // Process each row
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = i + 2; // Excel row number (1-indexed + header)

            try {
                // Validate required fields
                if (!row['Soru Metni'] || !row['Tip']) {
                    errors.push(`Satır ${rowNum}: Soru metni ve tip zorunludur.`);
                    continue;
                }

                const questionText = String(row['Soru Metni']).trim();
                const questionType = String(row['Tip']).toUpperCase().trim();

                // Validate question type
                if (!['MULTIPLE_CHOICE', 'LIKERT', 'OPEN'].includes(questionType)) {
                    errors.push(`Satır ${rowNum}: Geçersiz soru tipi: ${questionType}`);
                    continue;
                }

                // Parse options if provided
                let optionsConfig: string | undefined;
                if (row['Seçenekler']) {
                    try {
                        const optionsStr = String(row['Seçenekler']).trim();
                        // Try to parse as JSON
                        JSON.parse(optionsStr);
                        optionsConfig = optionsStr;
                    } catch (e) {
                        errors.push(`Satır ${rowNum}: Seçenekler geçerli JSON formatında değil.`);
                        continue;
                    }
                }

                const required = row['Zorunlu'] !== undefined
                    ? String(row['Zorunlu']).toLowerCase() === 'true' || row['Zorunlu'] === true
                    : true;

                importedQuestions.push({
                    text: questionText,
                    type: questionType as any,
                    optionsConfig,
                    required
                });
            } catch (error) {
                errors.push(`Satır ${rowNum}: İşlenirken hata oluştu.`);
            }
        }

        if (importedQuestions.length === 0) {
            return {
                success: false,
                message: 'Geçerli soru bulunamadı.',
                errors
            };
        }

        // Create translations and questions in transaction
        await prisma.$transaction(async (tx) => {
            for (const q of importedQuestions) {
                // Create translation key
                const textKey = `q-${assessmentId.substring(0, 8)}-${currentOrder}`;

                // Create translation
                await tx.translation.create({
                    data: {
                        key: textKey,
                        lang: 'tr',
                        value: q.text
                    }
                });

                // Create question
                await tx.question.create({
                    data: {
                        assessmentId,
                        type: q.type,
                        order: currentOrder,
                        required: q.required ?? true,
                        textKey,
                        optionsConfig: q.optionsConfig
                    }
                });

                currentOrder++;
            }
        });

        return {
            success: true,
            message: `${importedQuestions.length} soru başarıyla içe aktarıldı.`,
            imported: importedQuestions.length,
            errors: errors.length > 0 ? errors : undefined
        };
    } catch (error) {
        console.error('Import Questions Error:', error);
        return {
            success: false,
            message: 'Sorular içe aktarılırken hata oluştu.'
        };
    }
}

// Generate sample Excel template
export async function generateSampleTemplate() {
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
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sorular');

    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
