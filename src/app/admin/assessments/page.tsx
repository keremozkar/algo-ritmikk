import { getAssessments } from '@/lib/actions/assessment';
import CreateAssessmentForm from '@/features/admin/assessments/create-form';
import { AssessmentsClient } from '@/features/admin/assessments/assessments-client';

export default async function AssessmentsPage() {
    const assessments = await getAssessments();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900">Testler & Envanterler</h2>
                    <p className="text-slate-500">Sistemdeki tüm değerlendirme ve envanterleri buradan yönetin.</p>
                </div>
                <CreateAssessmentForm />
            </div>

            <AssessmentsClient initialData={assessments} />
        </div>
    );
}
