import type { ReactNode } from 'react';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

type Props = { title: string; subtitle?: string; actions?: ReactNode; width?: number; children: ReactNode };

/** The page frame every screen shares: title, one-line purpose, and the page's main action. */
export default function Page({ title, subtitle, actions, width = 1200, children }: Props) {
    return (
        <main style={{ maxWidth: width, margin: '0 auto', padding: '32px 16px 48px' }}>
            <VStack gap={4}>
                <HStack justify="between" align="center" gap={2} wrap="wrap">
                    <VStack gap={0.5}>
                        <Heading level={1}>{title}</Heading>
                        {subtitle && <Text color="secondary">{subtitle}</Text>}
                    </VStack>
                    {actions}
                </HStack>
                {children}
            </VStack>
        </main>
    );
}
