import { useQuery } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { SDUIScreenSchema, type SDUIScreen } from '@/types/sdui';

const CACHE_PREFIX = 'thestaff_sdui_cache_v1_';

function getCurrentPlatform(): 'web' | 'ios' | 'android' {
    const platform = Capacitor.getPlatform();
    if (platform === 'ios' || platform === 'android') return platform;
    return 'web';
}

function readLocalCache(screenKey: string): SDUIScreen | undefined {
    try {
        const raw = localStorage.getItem(`${CACHE_PREFIX}${screenKey}`);
        if (!raw) return undefined;
        const parsed = SDUIScreenSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : undefined;
    } catch {
        return undefined;
    }
}

function writeLocalCache(screenKey: string, data: SDUIScreen): void {
    try {
        localStorage.setItem(`${CACHE_PREFIX}${screenKey}`, JSON.stringify(data));
    } catch {
        // Ignore storage quota errors
    }
}

export function useSDUILayout(screenKey: string, fallbackLayout?: SDUIScreen) {
    const platform = getCurrentPlatform();
    const cachedData = readLocalCache(screenKey) ?? fallbackLayout;

    return useQuery<SDUIScreen | null>({
        queryKey: ['sdui-layout', screenKey, platform],
        initialData: cachedData,
        staleTime: 5 * 60 * 1000, // 5 minutes fresh
        gcTime: 24 * 60 * 60 * 1000, // 24 hours in memory
        retry: 1,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('sdui_screen_layouts')
                .select('screen_key, layout_version, blocks')
                .eq('screen_key', screenKey)
                .in('platform', ['all', platform])
                .eq('is_published', true)
                .order('layout_version', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error || !data) {
                return cachedData ?? null;
            }

            const candidate = {
                screenId: data.screen_key,
                version: data.layout_version,
                blocks: Array.isArray(data.blocks) ? data.blocks : [],
            };

            const validated = SDUIScreenSchema.safeParse(candidate);
            if (!validated.success) {
                console.warn(`[SDUI] Schema validation failed for "${screenKey}":`, validated.error.flatten());
                return cachedData ?? null;
            }

            writeLocalCache(screenKey, validated.data);
            return validated.data;
        },
    });
}
