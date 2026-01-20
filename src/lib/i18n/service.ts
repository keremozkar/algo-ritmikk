import prisma from '@/lib/prisma';
import { unstable_cache } from 'next/cache';

export type TranslationMap = Record<string, string>;

export const getTranslations = unstable_cache(
    async (lang: string): Promise<TranslationMap> => {
        try {
            const translations = await prisma.translation.findMany({
                where: { lang },
            });

            // Reduce to key-value map
            return translations.reduce((acc, curr) => {
                acc[curr.key] = curr.value;
                return acc;
            }, {} as TranslationMap);
        } catch (error) {
            console.error('Failed to fetch translations', error);
            return {};
        }
    },
    ['translations-cache'], // Cache key
    { revalidate: 3600, tags: ['translations'] } // Revalidate every hour or on-demand
);

// Helper for server components
export async function getDictionary(lang: string = 'tr') {
    return getTranslations(lang);
}
