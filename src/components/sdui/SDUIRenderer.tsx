import React, { Component, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Browser } from '@capacitor/browser';
import { useSDUILayout } from '@/hooks/useSDUILayout';
import {
    SDUIBlockSchema,
    validateSDUIAction,
    type SDUIAction,
    type SDUIBlock,
    type SDUIScreen,
} from '@/types/sdui';
import { SDUI_BLOCK_REGISTRY } from './registry';

// Bump this when releasing new native/client SDUI block types
export const CLIENT_SDUI_VERSION = '1.0.0';

function isVersionSupported(minVersion: string, currentVersion: string): boolean {
    const minParts = minVersion.split('.').map(Number);
    const curParts = currentVersion.split('.').map(Number);
    for (let i = 0; i < Math.max(minParts.length, curParts.length); i++) {
        const min = minParts[i] ?? 0;
        const cur = curParts[i] ?? 0;
        if (cur > min) return true;
        if (cur < min) return false;
    }
    return true;
}

// Fault-isolated boundary so one bad block never breaks the screen
class BlockErrorBoundary extends Component<
    { blockId: string; children: ReactNode },
    { hasError: boolean }
> {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error: unknown) {
        console.warn(`[SDUI] Block "${this.props.blockId}" failed to render:`, error);
    }

    render() {
        if (this.state.hasError) return null;
        return this.props.children;
    }
}

export interface SDUIBlockCallbacks {
    onReflectVerse?: (reference: string) => void;
    onUsePrompt?: (text: string) => void;
}

export interface SDUIRegistryEntry {
    component: React.ComponentType<{
        props: any;
        onAction: (action?: SDUIAction) => Promise<void>;
        callbacks?: SDUIBlockCallbacks;
    }>;
    skeleton?: React.ComponentType;
}

interface SDUIRendererProps {
    screenKey: string;
    fallbackLayout?: SDUIScreen;
    className?: string;
    callbacks?: SDUIBlockCallbacks;
}

export const SDUIRenderer: React.FC<SDUIRendererProps> = ({
    screenKey,
    fallbackLayout,
    className = 'space-y-4',
    callbacks,
}) => {
    const navigate = useNavigate();
    const { data: layout, isLoading } = useSDUILayout(screenKey, fallbackLayout);

    const handleAction = async (rawAction?: SDUIAction) => {
        const action = validateSDUIAction(rawAction);
        if (!action) return;

        if (Capacitor.isNativePlatform()) {
            await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
        }

        switch (action.type) {
            case 'NAVIGATE':
                navigate(action.route);
                break;
            case 'EXTERNAL_URL':
                if (Capacitor.isNativePlatform()) {
                    await Browser.open({ url: action.url });
                } else {
                    window.open(action.url, '_blank', 'noopener,noreferrer');
                }
                break;
            case 'OPEN_SHEET':
                window.dispatchEvent(
                    new CustomEvent('thestaff:open-sheet', { detail: { sheetId: action.sheetId } })
                );
                break;
        }
    };

    if (isLoading && !layout) {
        const skeletonBlocks = fallbackLayout?.blocks ?? [];
        if (skeletonBlocks.length > 0) {
            return (
                <div className={className} aria-busy="true">
                    {skeletonBlocks.map((block) => {
                        const Skeleton = SDUI_BLOCK_REGISTRY[block.component]?.skeleton;
                        return Skeleton ? (
                            <Skeleton key={`skeleton-${block.id}`} />
                        ) : (
                            <div
                                key={`skeleton-${block.id}`}
                                className="h-36 w-full animate-pulse rounded-2xl bg-muted/60"
                            />
                        );
                    })}
                </div>
            );
        }

        return (
            <div className={className} aria-busy="true">
                <div className="min-h-[228px] w-full animate-pulse rounded-2xl bg-muted/60" />
                <div className="min-h-[214px] w-full animate-pulse rounded-2xl bg-muted/40" />
            </div>
        );
    }

    if (!layout || layout.blocks.length === 0) {
        return null;
    }

    return (
        <div className={className}>
            {layout.blocks.map((rawBlock: SDUIBlock) => {
                const parsed = SDUIBlockSchema.safeParse(rawBlock);
                if (!parsed.success) {
                    console.warn(`[SDUI] Invalid block skipped on "${screenKey}":`, parsed.error.flatten());
                    return null;
                }

                const block = parsed.data;
                if (!isVersionSupported(block.minAppVersion, CLIENT_SDUI_VERSION)) {
                    return null;
                }

                const entry = SDUI_BLOCK_REGISTRY[block.component];
                if (!entry) {
                    console.warn(`[SDUI] Unregistered component type: ${block.component}`);
                    return null;
                }

                const BlockComponent = entry.component;

                return (
                    <BlockErrorBoundary key={block.id} blockId={block.id}>
                        <BlockComponent
                            props={block.props}
                            onAction={handleAction}
                            callbacks={callbacks}
                        />
                    </BlockErrorBoundary>
                );
            })}
        </div>
    );
};
