'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { createAssessment } from '@/lib/actions/assessment';
import { Plus } from 'lucide-react';

const initialState = {
    message: '',
};

export default function CreateAssessmentForm() {
    const [state, formAction] = useActionState(createAssessment, initialState);

    return (
        <form action={formAction}>
            <input type="hidden" name="title" value="Yeni Taslak Test" />
            <input type="hidden" name="type" value="TEST" />
            <Button type="submit">
                <Plus className="mr-2 h-4 w-4" /> Yeni Oluştur
            </Button>
            {state?.message && <span className="text-red-500 text-sm ml-2">{state.message}</span>}
        </form>
    );
}
