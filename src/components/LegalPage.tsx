import { Banner } from '@astryxdesign/core/Banner';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import Page from './Page';

export type LegalSection = { heading: string; body: string[] };

/** A readable legal document: title, draft notice and numbered sections of plain paragraphs. */
export default function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  return (
    <Page title={title} subtitle={`Last updated ${updated}`} width={760}>
      <Banner status="warning" title="Draft: not yet reviewed by a lawyer. Fill in the [bracketed] items before launch." />
      {sections.map((s, i) => (
        <VStack key={s.heading} gap={1} as="section">
          <Heading level={2}>{`${i + 1}. ${s.heading}`}</Heading>
          {s.body.map(p => <Text key={p}>{p}</Text>)}
        </VStack>
      ))}
    </Page>
  );
}
