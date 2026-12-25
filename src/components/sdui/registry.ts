import type { SDUIRegistryEntry } from './SDUIRenderer';
import {
    DailyVerseHeroBlock,
    DailyVerseHeroBlockSkeleton,
} from './blocks/DailyVerseHeroBlock';
import {
    GuidedReflectionBlock,
    GuidedReflectionBlockSkeleton,
} from './blocks/GuidedReflectionBlock';
import {
    SanctuarySpotlightBlock,
    SanctuarySpotlightBlockSkeleton,
} from './blocks/SanctuarySpotlightBlock';

export const SDUI_BLOCK_REGISTRY: Record<string, SDUIRegistryEntry> = {
    DAILY_VERSE_HERO: {
        component: DailyVerseHeroBlock,
        skeleton: DailyVerseHeroBlockSkeleton,
    },
    GUIDED_REFLECTION_PROMPT: {
        component: GuidedReflectionBlock,
        skeleton: GuidedReflectionBlockSkeleton,
    },
    SANCTUARY_SPOTLIGHT_BANNER: {
        component: SanctuarySpotlightBlock,
        skeleton: SanctuarySpotlightBlockSkeleton,
    },
};
