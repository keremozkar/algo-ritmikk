'use client';

import { useState } from 'react';
import { Eye, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

interface Question {
    id: string;
    text: string;
    type: 'MULTIPLE_CHOICE' | 'LIKERT' | 'OPEN';
    options?: string;
    likertScale?: number;
    likertLabelMin?: string;
    likertLabelMax?: string;
}

interface TestPreviewProps {
    title: string;
    questions: Question[];
    trigger?: React.ReactNode;
}

// #14: Test Preview Component
export function TestPreview({ title, questions, trigger }: TestPreviewProps) {
    const [open, setOpen] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>({});

    const currentQuestion = questions[currentIndex];
    const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;

    const handleAnswer = (value: string) => {
        setAnswers(prev => ({ ...prev, [currentQuestion.id]: value }));
    };

    const goNext = () => {
        if (currentIndex < questions.length - 1) {
            setCurrentIndex(prev => prev + 1);
        }
    };

    const goPrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        }
    };

    const resetPreview = () => {
        setCurrentIndex(0);
        setAnswers({});
    };

    const renderQuestion = () => {
        if (!currentQuestion) return null;

        switch (currentQuestion.type) {
            case 'MULTIPLE_CHOICE':
                const options = currentQuestion.options?.split(',').map(o => o.trim()) || [];
                return (
                    <RadioGroup
                        value={answers[currentQuestion.id] || ''}
                        onValueChange={handleAnswer}
                        className="space-y-3"
                    >
                        {options.map((opt, idx) => (
                            <div key={idx} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-slate-50 cursor-pointer">
                                <RadioGroupItem value={opt} id={`opt-${idx}`} />
                                <Label htmlFor={`opt-${idx}`} className="flex-1 cursor-pointer">
                                    {opt}
                                </Label>
                            </div>
                        ))}
                    </RadioGroup>
                );

            case 'LIKERT':
                const scale = currentQuestion.likertScale || 5;
                const labelMin = currentQuestion.likertLabelMin || 'Katılmıyorum';
                const labelMax = currentQuestion.likertLabelMax || 'Katılıyorum';
                return (
                    <div className="space-y-4">
                        <div className="flex justify-between text-sm text-slate-500">
                            <span>{labelMin}</span>
                            <span>{labelMax}</span>
                        </div>
                        <RadioGroup
                            value={answers[currentQuestion.id] || ''}
                            onValueChange={handleAnswer}
                            className="flex justify-between"
                        >
                            {Array.from({ length: scale }, (_, i) => i + 1).map(num => (
                                <div key={num} className="flex flex-col items-center gap-2">
                                    <RadioGroupItem
                                        value={num.toString()}
                                        id={`likert-${num}`}
                                        className="h-8 w-8"
                                    />
                                    <Label htmlFor={`likert-${num}`} className="text-sm font-medium">
                                        {num}
                                    </Label>
                                </div>
                            ))}
                        </RadioGroup>
                    </div>
                );

            case 'OPEN':
                return (
                    <Textarea
                        value={answers[currentQuestion.id] || ''}
                        onChange={(e) => handleAnswer(e.target.value)}
                        placeholder="Cevabınızı buraya yazın..."
                        className="min-h-[150px]"
                    />
                );

            default:
                return null;
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetPreview(); }}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-2" />
                        Önizleme
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        <span>{title}</span>
                        <span className="text-sm font-normal text-slate-500">
                            Önizleme Modu
                        </span>
                    </DialogTitle>
                </DialogHeader>

                {questions.length === 0 ? (
                    <div className="py-12 text-center text-slate-500">
                        Henüz soru eklenmedi.
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Progress */}
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-600">
                                    Soru {currentIndex + 1} / {questions.length}
                                </span>
                                <span className="text-slate-500">
                                    %{Math.round(progress)}
                                </span>
                            </div>
                            <Progress value={progress} className="h-2" />
                        </div>

                        {/* Question Card */}
                        <Card className="border-l-4 border-l-blue-500">
                            <CardHeader>
                                <div className="flex items-start gap-4">
                                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
                                        {currentIndex + 1}
                                    </div>
                                    <div className="flex-1">
                                        <CardTitle className="text-lg font-medium leading-relaxed">
                                            {currentQuestion?.text || 'Soru metni'}
                                        </CardTitle>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {currentQuestion?.type === 'MULTIPLE_CHOICE' && 'Çoktan Seçmeli'}
                                            {currentQuestion?.type === 'LIKERT' && 'Likert Ölçeği'}
                                            {currentQuestion?.type === 'OPEN' && 'Açık Uçlu'}
                                        </p>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {renderQuestion()}
                            </CardContent>
                        </Card>

                        {/* Navigation */}
                        <div className="flex justify-between pt-4 border-t">
                            <Button
                                variant="outline"
                                onClick={goPrev}
                                disabled={currentIndex === 0}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" />
                                Önceki
                            </Button>

                            {currentIndex === questions.length - 1 ? (
                                <Button onClick={() => setOpen(false)} className="bg-green-600 hover:bg-green-700">
                                    Önizlemeyi Kapat
                                </Button>
                            ) : (
                                <Button onClick={goNext}>
                                    Sonraki
                                    <ChevronRight className="h-4 w-4 ml-1" />
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
