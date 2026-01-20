import { getSessionDetail } from '@/lib/actions/report';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import prisma from '@/lib/prisma';

export default async function SessionDetailPage({ params }: { params: Promise<{ sessionId: string }> }) {
    const { sessionId } = await params;
    const session = await getSessionDetail(sessionId);

    if (!session) notFound();

    // Fetch translations for questions and title
    const questionTextKeys = session.assignment.assessment.questions.map(q => q.textKey);
    const titleKey = session.assignment.assessment.titleKey;
    const allKeys = [titleKey, ...questionTextKeys];

    const translations = await prisma.translation.findMany({
        where: { key: { in: allKeys }, lang: 'tr' }
    });
    const textMap = translations.reduce((acc, t) => {
        acc[t.key] = t.value;
        return acc;
    }, {} as Record<string, string>);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900">Rapor Detayı</h2>
                    <p className="text-slate-500">{session.user.fullName} / {textMap[titleKey]}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Katılımcı</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p><strong>Ad Soyad:</strong> {session.user.fullName}</p>
                        <p><strong>Email:</strong> {session.user.email || '-'}</p>
                        <p><strong>Şirket:</strong> {session.assignment.tenant.name}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Test Bilgileri</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p><strong>Test:</strong> {textMap[titleKey]}</p>
                        <p><strong>Başlama:</strong> {new Date(session.startedAt).toLocaleString()}</p>
                        <p><strong>Bitiş:</strong> {session.finishedAt ? new Date(session.finishedAt).toLocaleString() : 'Tamamlanmadı'}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Sonuç</CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center justify-center pt-6">
                        <div className="text-center">
                            <span className="text-4xl font-bold text-blue-600">
                                {session.status === 'COMPLETED' ? 'Tamamlandı' : 'Devam Ediyor'}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Soru ve Cevaplar</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-6">
                        {session.assignment.assessment.questions.map((q, idx) => {
                            const answer = session.answers.find(a => a.questionId === q.id);
                            return (
                                <div key={q.id} className="pb-4 border-b last:border-0">
                                    <div className="flex items-start gap-3">
                                        <span className="bg-slate-100 text-slate-600 font-bold rounded px-2 py-1 text-xs">
                                            Q{idx + 1}
                                        </span>
                                        <div className="flex-1">
                                            <p className="font-medium text-slate-800 mb-2">{textMap[q.textKey]}</p>
                                            <div className="bg-blue-50 p-3 rounded-md border border-blue-100">
                                                <p className="text-sm font-semibold text-blue-900">
                                                    Cevap: <span className="font-normal">{answer?.value || 'Cevaplanmadı'}</span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
