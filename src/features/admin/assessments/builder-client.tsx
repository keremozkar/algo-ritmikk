'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableItem } from '@/components/dnd/sortable-item';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { saveAssessmentQuestions, updateAssessmentTitle } from '@/lib/actions/assessment';
import { GripVertical, Plus, Trash2, Save, Edit2, Loader2, Eye, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from '@/components/ui/dialog';
import { TestPreview } from '@/components/admin/test-preview';
import { ImportQuestionsDialog } from './import-dialog';

// Types (simplified for UI)
type QuestionUI = {
    id: string; // client-side temp id
    text: string;
    type: 'MULTIPLE_CHOICE' | 'LIKERT' | 'OPEN';
    options: string; // Comma separated for Multiple Choice
    likertScale?: number; // 3, 5, 7, 10
    likertLabelMin?: string;
    likertLabelMax?: string;
    sectionTitle?: string; // Bölüm başlığı
    sectionDescription?: string; // Bölüm açıklaması
};

export default function AssessmentBuilderClient({ assessmentId, initialQuestions, initialTitle }: { assessmentId: string, initialQuestions?: any[], initialTitle?: string }) {
    const router = useRouter();

    // Title State
    const [title, setTitle] = useState(initialTitle || 'Test');
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [tempTitle, setTempTitle] = useState(title);

    // Questions State
    const [questions, setQuestions] = useState<QuestionUI[]>(
        initialQuestions ? initialQuestions.map(q => {
            // Server might pass options as JSON for LIKERT or joined string for MC
            let opts = '';
            let lScale = 5;
            let lMin = 'Katılmıyorum';
            let lMax = 'Katılıyorum';

            try {
                const config = typeof q.optionsConfig === 'string' ? JSON.parse(q.optionsConfig) : q.optionsConfig;
                if (q.type === 'MULTIPLE_CHOICE' && Array.isArray(config)) {
                    opts = config.map((o: any) => o.label).join(',');
                } else if (q.type === 'LIKERT' && config) {
                    lScale = config.scale || 5;
                    lMin = config.labelMin || 'Katılmıyorum';
                    lMax = config.labelMax || 'Katılıyorum';
                }
            } catch (e) {
                opts = q.options || '';
            }

            return {
                id: q.id,
                text: q.text,
                type: q.type as any,
                options: opts,
                likertScale: lScale,
                likertLabelMin: lMin,
                likertLabelMax: lMax
            };
        }) : []
    );

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );
    const { toast } = useToast();

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            setQuestions((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
        }
    }

    function addQuestion() {
        const newQ: QuestionUI = {
            id: `temp-${Date.now()}`,
            text: '',
            type: 'MULTIPLE_CHOICE',
            options: 'A,B,C,D',
            likertScale: 5,
        };
        setQuestions([...questions, newQ]);
    }

    function updateQuestion(id: string, field: keyof QuestionUI, value: any) {
        setQuestions(questions.map(q => q.id === id ? { ...q, [field]: value } : q));
    }

    function removeQuestion(id: string) {
        setQuestions(questions.filter(q => q.id !== id));
    }

    const [isSaving, setIsSaving] = useState(false);

    async function handleSaveQuestions() {
        if (isSaving) return;
        setIsSaving(true);

        // Transform UI questions to Schema format
        const payload = questions.map(q => {
            let optionsPayload: any = [];

            if (q.type === 'MULTIPLE_CHOICE') {
                optionsPayload = q.options.split(',').map(o => ({ label: o.trim(), value: 0 }));
            } else if (q.type === 'LIKERT') {
                // Config for Likert
                optionsPayload = {
                    scale: q.likertScale || 5,
                    labelMin: q.likertLabelMin,
                    labelMax: q.likertLabelMax
                };
            }

            return {
                id: q.id,
                text: q.text,
                type: q.type,
                options: optionsPayload
            };
        });

        const result = await saveAssessmentQuestions(assessmentId, payload);
        if (result.success) {
            toast({
                title: '✓ Test Kaydedildi!',
                description: 'Değişiklikler başarıyla kaydedildi. Ana sayfaya yönlendiriliyorsunuz...'
            });
            setTimeout(() => {
                router.push('/admin/assessments');
                router.refresh();
            }, 1500);
        } else {
            setIsSaving(false);
            toast({ title: 'Hata', description: 'Kaydedilirken bir sorun oluştu.', variant: 'destructive' });
        }
    }

    async function handleSaveTitle() {
        const result = await updateAssessmentTitle(assessmentId, tempTitle);
        if (result.success) {
            setTitle(tempTitle);
            setIsEditingTitle(false);
            toast({ title: 'Başarılı', description: 'Başlık güncellendi.' });
        } else {
            toast({ title: 'Hata', description: 'Başlık güncellenemedi.' });
        }
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-120px)]">
            <div className="md:col-span-2 flex flex-col space-y-4 overflow-y-auto pr-4 pb-20">

                {/* Title Editor */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <h1 className="text-2xl font-bold">{title}</h1>
                        <Dialog open={isEditingTitle} onOpenChange={setIsEditingTitle}>
                            <DialogTrigger asChild>
                                <Button variant="ghost" size="icon"><Edit2 size={16} /></Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Başlığı Düzenle</DialogTitle>
                                </DialogHeader>
                                <Input value={tempTitle} onChange={(e) => setTempTitle(e.target.value)} />
                                <DialogFooter>
                                    <Button onClick={handleSaveTitle}>Kaydet</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>

                    <div className="flex items-center gap-2">
                        <ImportQuestionsDialog assessmentId={assessmentId} />
                        <TestPreview title={title} questions={questions} />
                    </div>
                </div>

                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={questions.map(q => q.id)} strategy={verticalListSortingStrategy}>
                        <div className="space-y-4">
                            {questions.map((q) => (
                                <SortableItem key={q.id} id={q.id}>
                                    {({ attributes, listeners }) => (
                                        <Card className="group relative hover:border-blue-400 transition-colors">
                                            <div
                                                {...attributes}
                                                {...listeners}
                                                className="absolute left-2 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing text-slate-400 opacity-0 group-hover:opacity-100 p-2 hover:bg-slate-100 rounded-md transition-all"
                                            >
                                                <GripVertical size={20} />
                                            </div>
                                            <CardContent className="p-4 pl-12 space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <Select value={q.type} onValueChange={(v) => updateQuestion(q.id, 'type', v as any)}>
                                                        <SelectTrigger className="w-[180px]">
                                                            <SelectValue placeholder="Soru Tipi" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="MULTIPLE_CHOICE">Çoktan Seçmeli</SelectItem>
                                                            <SelectItem value="LIKERT">Likert Ölçeği</SelectItem>
                                                            <SelectItem value="OPEN">Açık Uçlu</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <Button variant="ghost" size="icon" onClick={() => removeQuestion(q.id)} className="text-red-500">
                                                        <Trash2 size={16} />
                                                    </Button>
                                                </div>

                                                {/* Section Fields */}
                                                <div className="bg-blue-50 p-3 rounded-md border border-blue-100 space-y-2">
                                                    <Label className="text-xs text-blue-700 font-semibold">📑 Bölüm Bilgileri (Opsiyonel)</Label>
                                                    <Input
                                                        placeholder="Bölüm başlığı (örn: BÖLÜM 1: İletişimsel İç Görü)"
                                                        value={q.sectionTitle || ''}
                                                        onChange={(e) => updateQuestion(q.id, 'sectionTitle', e.target.value)}
                                                        className="bg-white text-sm"
                                                    />
                                                    <Textarea
                                                        placeholder="Bölüm açıklaması (örn: Bu bölüm, kişinin kendi iletişim davranışlarını ne kadar analiz edebildiğini ölçer.)"
                                                        value={q.sectionDescription || ''}
                                                        onChange={(e) => updateQuestion(q.id, 'sectionDescription', e.target.value)}
                                                        className="bg-white text-sm min-h-[60px]"
                                                    />
                                                </div>

                                                <Textarea
                                                    placeholder="Soru metni..."
                                                    value={q.text}
                                                    onChange={(e) => updateQuestion(q.id, 'text', e.target.value)}
                                                    className="bg-slate-50 min-h-[80px]"
                                                />

                                                {q.type === 'MULTIPLE_CHOICE' && (
                                                    <div className="bg-slate-50 p-3 rounded-md border border-slate-100">
                                                        <Label className="text-xs text-slate-500 mb-1 block">Şıklar (Virgül ile ayırın)</Label>
                                                        <Input
                                                            value={q.options}
                                                            onChange={(e) => updateQuestion(q.id, 'options', e.target.value)}
                                                            placeholder="Örn: Evet, Hayır, Belki"
                                                        />
                                                    </div>
                                                )}

                                                {q.type === 'LIKERT' && (
                                                    <div className="bg-slate-50 p-3 rounded-md border border-slate-100 grid grid-cols-3 gap-2">
                                                        <div className="col-span-1">
                                                            <Label className="text-xs text-slate-500">Ölçek (1-N)</Label>
                                                            <Select
                                                                value={q.likertScale?.toString() || "5"}
                                                                onValueChange={(v) => updateQuestion(q.id, 'likertScale', parseInt(v))}
                                                            >
                                                                <SelectTrigger className="h-8 text-xs">
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="3">1 - 3</SelectItem>
                                                                    <SelectItem value="5">1 - 5</SelectItem>
                                                                    <SelectItem value="7">1 - 7</SelectItem>
                                                                    <SelectItem value="10">1 - 10</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                        <div>
                                                            <Label className="text-xs text-slate-500">Min Etiketi</Label>
                                                            <Input
                                                                className="h-8 text-xs"
                                                                value={q.likertLabelMin || ''}
                                                                onChange={(e) => updateQuestion(q.id, 'likertLabelMin', e.target.value)}
                                                                placeholder="Örn: Katılmıyorum"
                                                            />
                                                        </div>
                                                        <div>
                                                            <Label className="text-xs text-slate-500">Max Etiketi</Label>
                                                            <Input
                                                                className="h-8 text-xs"
                                                                value={q.likertLabelMax || ''}
                                                                onChange={(e) => updateQuestion(q.id, 'likertLabelMax', e.target.value)}
                                                                placeholder="Örn: Katılıyorum"
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>
                                    )}
                                </SortableItem>
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>

                {questions.length === 0 && (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg text-slate-400 bg-slate-50">
                        <Plus className="mx-auto h-8 w-8 mb-2 opacity-50" />
                        <p>Henüz soru eklenmedi.</p>
                        <Button onClick={addQuestion} variant="link">İlk soruyu ekle</Button>
                    </div>
                )}
            </div>

            {/* Right: Actions */}
            <div className="space-y-4">
                <Card className="sticky top-4 border-l-4 border-l-blue-500 shadow-md">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg">İşlemler</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Button onClick={addQuestion} className="w-full bg-white text-slate-900 border hover:bg-slate-50 font-medium">
                            <Plus className="mr-2 h-4 w-4" /> Soru Ekle
                        </Button>
                        <div className="h-px bg-slate-100 my-2" />
                        <Button
                            onClick={handleSaveQuestions}
                            disabled={isSaving}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-sm disabled:opacity-70 transition-all active:scale-[0.98]"
                        >
                            {isSaving ? (
                                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Kaydediliyor...</>
                            ) : (
                                <><Save className="mr-2 h-4 w-4" /> Değişiklikleri Kaydet</>
                            )}
                        </Button>
                        <p className="text-[10px] text-center text-slate-400">
                            Kaydetmeden önce "Önizleme" yaparak kontrol edebilirsiniz.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
