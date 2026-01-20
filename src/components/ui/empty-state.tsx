'use client';

import { FileQuestion, Building2, Users, ClipboardList, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

type EmptyStateType = 'assessments' | 'tenants' | 'users' | 'reports' | 'questions' | 'generic';

const emptyStateConfig: Record<EmptyStateType, {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    description: string;
}> = {
    assessments: {
        icon: FileQuestion,
        title: 'Henüz test eklenmedi',
        description: 'İlk testinizi oluşturarak başlayın. Çoktan seçmeli, Likert veya açık uçlu sorular ekleyebilirsiniz.'
    },
    tenants: {
        icon: Building2,
        title: 'Henüz şirket eklenmedi',
        description: 'Müşteri şirketlerinizi ekleyin ve onlara test atamaları yapın.'
    },
    users: {
        icon: Users,
        title: 'Henüz kullanıcı yok',
        description: 'Katılımcılar teste başladığında burada görünecekler.'
    },
    reports: {
        icon: ClipboardList,
        title: 'Henüz rapor yok',
        description: 'Tamamlanan test oturumları burada raporlanacak.'
    },
    questions: {
        icon: FileQuestion,
        title: 'Henüz soru eklenmedi',
        description: 'Bu teste soru eklemek için "Soru Ekle" butonunu kullanın.'
    },
    generic: {
        icon: FileQuestion,
        title: 'Veri bulunamadı',
        description: 'Aradığınız kriterlere uygun veri bulunmuyor.'
    }
};

interface EmptyStateProps {
    type: EmptyStateType;
    action?: {
        label: string;
        onClick: () => void;
    };
    customTitle?: string;
    customDescription?: string;
}

// #10: Improved Empty States
export function EmptyState({ type, action, customTitle, customDescription }: EmptyStateProps) {
    const config = emptyStateConfig[type];
    const Icon = config.icon;

    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-6 shadow-inner">
                <Icon className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
                {customTitle || config.title}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mb-6">
                {customDescription || config.description}
            </p>
            {action && (
                <Button onClick={action.onClick} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    {action.label}
                </Button>
            )}
        </div>
    );
}

// Search Empty State
export function SearchEmptyState({ query }: { query: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mb-4">
                <FileQuestion className="w-8 h-8 text-amber-500" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
                Sonuç bulunamadı
            </h3>
            <p className="text-sm text-slate-500 max-w-md">
                "<span className="font-medium text-slate-700">{query}</span>" araması için sonuç bulunamadı.
                Farklı anahtar kelimeler deneyebilirsiniz.
            </p>
        </div>
    );
}
