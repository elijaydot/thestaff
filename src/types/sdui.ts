import { z } from 'zod';

// Whitelisted internal route prefixes for App Store compliance (Guideline 2.5.2 & 4.2)
const ALLOWED_ROUTE_PREFIXES = [
    '/',
    '/entries',
    '/bible',
    '/challenges',
    '/letters',
    '/prayers',
    '/reflect',
    '/staff',
    '/insights',
    '/family',
    '/achievements',
    '/settings',
    '/blog',
    '/notifications',
] as const;

export function isAllowedInternalRoute(route: string): boolean {
    if (!route.startsWith('/') || route.startsWith('//')) return false;
    const cleanPath = route.split('?')[0].split('#')[0];
    if (cleanPath === '/') return true;
    return ALLOWED_ROUTE_PREFIXES.some(
        (prefix) => prefix !== '/' && (cleanPath === prefix || cleanPath.startsWith(`${prefix}/`))
    );
}

// 1. Strict Action Allowlist (Prevents XSS / Open Redirects)
export const SDUIActionSchema = z.discriminatedUnion('type', [
    z.object({
        type: z.literal('NAVIGATE'),
        route: z.string().refine(isAllowedInternalRoute, {
            message: 'Route is not in the internal navigation allowlist',
        }),
    }),
    z.object({ type: z.literal('OPEN_SHEET'), sheetId: z.string().min(1) }),
    z.object({ type: z.literal('EXTERNAL_URL'), url: z.string().url().startsWith('https://') }),
]);

export type SDUIAction = z.infer<typeof SDUIActionSchema>;

export function validateSDUIAction(action: unknown): SDUIAction | null {
    const parsed = SDUIActionSchema.safeParse(action);
    return parsed.success ? parsed.data : null;
}

// Shared sub-schemas
export const ReflectionCategorySchema = z.enum(['daily', 'weekly', 'deep', 'scripture']);
export type ReflectionCategory = z.infer<typeof ReflectionCategorySchema>;

export const DailyVerseHeroPropsSchema = z.object({
    eyebrow: z.string().default('Verse of the Day'),
    variant: z.enum(['parchment', 'gold']).default('parchment'),
    showReflectButton: z.boolean().default(true),
    showReadChapterButton: z.boolean().default(true),
    readChapterRoute: z
        .string()
        .refine(isAllowedInternalRoute, { message: 'Invalid Bible route' })
        .default('/bible'),
    overrideVerse: z
        .object({
            text: z.string().min(1),
            reference: z.string().min(1),
            version: z.string().optional(),
            label: z.string().optional(),
        })
        .optional(),
});

export const GuidedReflectionPropsSchema = z.object({
    eyebrow: z.string().default('Guided Reflection'),
    defaultCategory: ReflectionCategorySchema.default('daily'),
    allowedCategories: z
        .array(ReflectionCategorySchema)
        .min(1)
        .default(['daily', 'weekly', 'deep', 'scripture']),
    ctaLabel: z.string().default('Use This Prompt'),
    customPrompts: z
        .array(
            z.object({
                id: z.string().min(1),
                text: z.string().min(1),
                category: ReflectionCategorySchema,
            })
        )
        .optional(),
});

export const SanctuarySpotlightPropsSchema = z.object({
    eyebrow: z.string(),
    title: z.string(),
    description: z.string(),
    ctaLabel: z.string(),
    tone: z.enum(['parchment', 'gold', 'sage', 'wood']).default('sage'),
    icon: z.enum(['flame', 'sparkles', 'heart', 'book', 'compass']).default('sparkles'),
    badgeLabel: z.string().optional(),
    imageUrl: z.string().url().startsWith('https://').optional(),
    action: SDUIActionSchema,
});

export type DailyVerseHeroProps = z.infer<typeof DailyVerseHeroPropsSchema>;
export type GuidedReflectionProps = z.infer<typeof GuidedReflectionPropsSchema>;
export type SanctuarySpotlightProps = z.infer<typeof SanctuarySpotlightPropsSchema>;

// 2. Modular Component Blocks (YouVersion Style)
export const SDUIBlockSchema = z.discriminatedUnion('component', [
    z.object({
        id: z.string(),
        component: z.literal('DAILY_VERSE_HERO'),
        minAppVersion: z.string().default('1.0.0'),
        props: DailyVerseHeroPropsSchema,
    }),
    z.object({
        id: z.string(),
        component: z.literal('GUIDED_REFLECTION_PROMPT'),
        minAppVersion: z.string().default('1.0.0'),
        props: GuidedReflectionPropsSchema,
    }),
    z.object({
        id: z.string(),
        component: z.literal('SANCTUARY_SPOTLIGHT_BANNER'),
        minAppVersion: z.string().default('1.0.0'),
        props: SanctuarySpotlightPropsSchema,
    }),
    z.object({
        id: z.string(),
        component: z.literal('HERO_DAILY_CARD'),
        minAppVersion: z.string().default('1.0.0'),
        props: z.object({
            eyebrow: z.string(),
            title: z.string(),
            subtitle: z.string().optional(),
            backgroundImageUrl: z.string().url(),
            overlayOpacity: z.number().min(0).max(0.9).default(0.45),
            ctaLabel: z.string().optional(),
            action: SDUIActionSchema.optional(),
        }),
    }),
    z.object({
        id: z.string(),
        component: z.literal('HORIZONTAL_STORY_RAIL'),
        minAppVersion: z.string().default('1.0.0'),
        props: z.object({
            sectionTitle: z.string(),
            items: z.array(
                z.object({
                    id: z.string(),
                    label: z.string(),
                    thumbnailUrl: z.string().url(),
                    isCompleted: z.boolean().default(false),
                    action: SDUIActionSchema,
                })
            ),
        }),
    }),
    z.object({
        id: z.string(),
        component: z.literal('ACTION_BANNER'),
        minAppVersion: z.string().default('1.0.0'),
        props: z.object({
            tone: z.enum(['brand', 'neutral', 'accent']),
            title: z.string(),
            description: z.string(),
            action: SDUIActionSchema,
        }),
    }),
]);

export const SDUIScreenSchema = z.object({
    screenId: z.string(),
    version: z.number(),
    ttlSeconds: z.number().default(300),
    blocks: z.array(SDUIBlockSchema),
});

export type SDUIScreen = z.infer<typeof SDUIScreenSchema>;
export type SDUIBlock = z.infer<typeof SDUIBlockSchema>;
