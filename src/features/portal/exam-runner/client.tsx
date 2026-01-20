'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { saveAnswer, finishExam } from '@/lib/actions/runner';
import { useRouter } from 'next/navigation';

type Question = {
    id: string;
    text: string;
    type: string;
    optionsConfig: string | null;
    sectionTitle?: string | null;
    sectionDescription?: string | null;
};

export default function ExamRunnerClient({
    sessionId,
    questions,
    startTime,
    initialAnswers = {}
}: {
    sessionId: string,
    questions: Question[],
    startTime: string,
    initialAnswers?: Record<string, string>
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const currentQ = questions[currentIndex];
    const isLast = currentIndex === questions.length - 1;

    // Check if this is the first question of a new section
    const isNewSection = currentIndex === 0 ||
        (currentQ.sectionTitle && currentQ.sectionTitle !== questions[currentIndex - 1]?.sectionTitle);

    // Hydrate answers from local storage? For now, start fresh. or fetch from server.

    async function handleOptionSelect(val: string) {
        // Optimistic update
        setAnswers(prev => ({ ...prev, [currentQ.id]: val }));

        // Save to server
        try {
            const result = await saveAnswer(sessionId, currentQ.id, val);
            console.log('Answer saved:', { questionId: currentQ.id, value: val, result });
            if (!result.success) {
                console.error('Failed to save answer:', result);
            }
        } catch (error) {
            console.error('Error saving answer:', error);
        }
    }

    async function handleNext() {
        // Ensure current answer is saved before proceeding
        const currentAnswer = answers[currentQ.id];
        if (currentAnswer) {
            try {
                await saveAnswer(sessionId, currentQ.id, currentAnswer);
            } catch (error) {
                console.error('Error saving answer before next:', error);
            }
        }

        if (isLast) {
            setLoading(true);
            const result = await finishExam(sessionId);
            console.log('Exam finished:', result);
            // Redirect or show done
            router.refresh(); // will hit the 'COMPLETED' check in server component
        } else {
            setCurrentIndex(prev => prev + 1);
        }
    }

    // Parse Options
    let options: any = null;
    try {
        if (currentQ.optionsConfig) {
            options = JSON.parse(currentQ.optionsConfig);
        }
    } catch (e) {
        console.error('Error parsing options:', e);
    }

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col items-center pt-10 px-4">
            <div className="w-full max-w-2xl mb-6 flex justify-between text-sm text-slate-500 font-medium">
                <span>Soru {currentIndex + 1} / {questions.length}</span>
                <span>Başlangıç: {new Date(startTime).toLocaleTimeString()}</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full max-w-2xl bg-white rounded-full h-2 mb-8 shadow-sm">
                <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
            </div>

            {/* Section Header */}
            {isNewSection && currentQ.sectionTitle && (
                <div className="w-full max-w-2xl mb-6 p-6 bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl shadow-lg text-white">
                    <h2 className="text-2xl font-bold mb-2">{currentQ.sectionTitle}</h2>
                    {currentQ.sectionDescription && (
                        <p className="text-blue-100 leading-relaxed">{currentQ.sectionDescription}</p>
                    )}
                </div>
            )}

            <Card className="w-full max-w-2xl shadow-md">
                <CardContent className="p-8 space-y-8">
                    <h2 className="text-xl font-semibold text-slate-800 leading-relaxed">
                        {currentQ.text}
                    </h2>

                    <div className="space-y-3">
                        {currentQ.type === 'MULTIPLE_CHOICE' && options && Array.isArray(options) && options.map((opt: any, idx: number) => (
                            <div
                                key={idx}
                                onClick={() => handleOptionSelect(opt.label)}
                                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${answers[currentQ.id] === opt.label
                                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                                    : 'border-slate-200 hover:border-slate-300'
                                    }`}
                            >
                                {opt.label}
                            </div>
                        ))}

                        {currentQ.type === 'LIKERT' && (
                            <div className="space-y-4">
                                <div className="flex justify-between py-4">
                                    {Array.from({ length: options?.scale || 5 }, (_, i) => i + 1).map(val => (
                                        <button
                                            key={val}
                                            onClick={() => handleOptionSelect(val.toString())}
                                            className={`w-10 h-10 md:w-12 md:h-12 rounded-full border-2 font-bold flex items-center justify-center transition-all ${answers[currentQ.id] === val.toString()
                                                ? 'bg-blue-600 text-white border-blue-600 scale-110'
                                                : 'border-slate-300 hover:border-blue-400'
                                                }`}
                                        >
                                            {val}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex justify-between text-xs font-semibold text-slate-500 px-1">
                                    <span>{options?.labelMin || 'Katılmıyorum'}</span>
                                    <span>{options?.labelMax || 'Katılıyorum'}</span>
                                </div>
                            </div>
                        )}

                        {currentQ.type === 'OPEN' && (
                            <textarea
                                className="w-full p-3 border rounded-md"
                                rows={4}
                                placeholder="Cevabınızı buraya yazınız..."
                                value={answers[currentQ.id] || ''}
                                onChange={(e) => handleOptionSelect(e.target.value)}
                            />
                        )}
                    </div>

                    <div className="flex justify-between pt-4 border-t">
                        <Button
                            variant="outline"
                            onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                            disabled={currentIndex === 0}
                        >
                            Geri
                        </Button>
                        <Button onClick={handleNext} disabled={loading} className="bg-blue-600 hover:bg-blue-700 min-w-[100px]">
                            {loading ? '...' : (isLast ? 'Bitir' : 'İleri')}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
