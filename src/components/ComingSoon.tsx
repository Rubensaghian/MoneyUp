import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import Page from './Page';

export default function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <Page title={title}>
      <Card padding={6}><EmptyState title="Coming soon" description={description} headingLevel={2} /></Card>
    </Page>
  );
}
