'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import ExamStartForm from '@/features/portal/exam-start-form';
import { BookOpen, MapPin, ClipboardCheck } from 'lucide-react';

export function PortalAssessmentsList({ tenant, assignments }: { tenant: any, assignments: any[] }) {
    const [selectedAssignment, setSelectedAssignment] = useState<any>(null);

    if (assignments.length === 0) {
        return (
            <div className="text-center py-20">
                <div className="bg-slate-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <ClipboardCheck className="w-10 h-10 text-slate-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900">Atanmış Test Bulunamadı</h3>
                <p className="text-slate-500 max-w-sm mx-auto mt-2">
                    Henüz size atanmış bir değerlendirme bulunmuyor. Lütfen yöneticinizle iletişime geçin.
                </p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            {assignments.map((a) => (
                <Card key={a.id} className="relative overflow-hidden group hover:shadow-lg transition-all border-slate-200">
                    <div className="absolute top-0 left-0 w-1 h-full bg-blue-600" />
                    <CardHeader className="pb-4">
                        <div className="flex justify-between items-start">
                            <div className="bg-blue-50 text-blue-700 p-2 rounded-lg mb-2">
                                <BookOpen className="w-5 h-5" />
                            </div>
                        </div>
                        <CardTitle className="text-xl group-hover:text-blue-600 transition-colors">
                            {a.assessment.title}
                        </CardTitle>
                        <CardDescription>
                            {a.assessment.type === 'TEST' ? 'Yetkinlik Değerlendirme' : 'Envanter Uygulaması'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button className="w-full bg-slate-900 hover:bg-blue-700 text-white font-semibold">
                                    Sınava Katıl
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle>{a.assessment.title}</DialogTitle>
                                    <div className="text-sm text-slate-500">
                                        Devam etmek için aşağıdaki bilgileri doldurunuz.
                                    </div>
                                </DialogHeader>
                                <div className="mt-4">
                                    <ExamStartForm
                                        tenantCode={tenant.code}
                                        assignmentId={a.id}
                                    />
                                </div>
                            </DialogContent>
                        </Dialog>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
