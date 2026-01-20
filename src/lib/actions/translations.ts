'use server';

import prisma from '@/lib/prisma';

// Simple in-memory cache for translations
const translationCache = new Map<string, { value: string; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// #17: Translation helper with caching
export async function getTranslations(keys: string[], lang: string = 'tr'): Promise<Record<string, string>> {
    if (keys.length === 0) return {};

    const now = Date.now();
    const result: Record<string, string> = {};
    const missingKeys: string[] = [];

    // Check cache first
    for (const key of keys) {
        const cacheKey = `${key}:${lang}`;
        const cached = translationCache.get(cacheKey);

        if (cached && (now - cached.timestamp) < CACHE_TTL) {
            result[key] = cached.value;
        } else {
            missingKeys.push(key);
        }
    }

    // Fetch missing from database
    if (missingKeys.length > 0) {
        const translations = await prisma.translation.findMany({
            where: { key: { in: missingKeys }, lang }
        });

        for (const t of translations) {
            result[t.key] = t.value;
            translationCache.set(`${t.key}:${lang}`, {
                value: t.value,
                timestamp: now
            });
        }
    }

    return result;
}

// Get single translation
export async function getTranslation(key: string, lang: string = 'tr'): Promise<string | null> {
    const translations = await getTranslations([key], lang);
    return translations[key] || null;
}

// Clear cache (useful after updates)
export async function clearTranslationCache(keys?: string[]) {
    if (keys) {
        for (const key of keys) {
            translationCache.delete(`${key}:tr`);
            translationCache.delete(`${key}:en`);
        }
    } else {
        translationCache.clear();
    }
}

// Create or update translation
export async function upsertTranslation(key: string, value: string, lang: string = 'tr') {
    try {
        await prisma.translation.upsert({
            where: { key_lang: { key, lang } },
            update: { value },
            create: { key, lang, value }
        });

        // Clear cache for this key
        translationCache.delete(`${key}:${lang}`);

        return { success: true };
    } catch (error) {
        console.error('Upsert Translation Error:', error);
        return { success: false, message: 'Çeviri kaydedilemedi.' };
    }
}

// Delete translations by key pattern
export async function deleteTranslationsByPattern(keyPattern: string) {
    try {
        await prisma.translation.deleteMany({
            where: { key: { startsWith: keyPattern } }
        });

        // Clear matching cache entries
        for (const [cacheKey] of translationCache) {
            if (cacheKey.startsWith(keyPattern)) {
                translationCache.delete(cacheKey);
            }
        }

        return { success: true };
    } catch (error) {
        console.error('Delete Translations Error:', error);
        return { success: false };
    }
}
