import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

const features = [
  { title: 'All your accounts', text: 'Connect your banks and cards, or add accounts by hand, and see every balance in one place.' },
  { title: 'Budgets that keep pace', text: 'Set a budget per category and see at a glance whether you are on track this month.' },
  { title: 'Cash flow over time', text: 'See what came in and went out each month, and drill into the transactions behind it.' },
  { title: 'Your data, your control', text: 'Bank connections go through Plaid, so Plata Up never sees your bank password. Disconnect or delete your account any time.' },
];

/** What logged-out visitors see at "/": what Plata Up is, plus the way in. Legal links are in the site footer. */
export default function LandingPage() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '56px 16px 32px' }}>
      <VStack gap={6}>
        <VStack gap={2} align="center">
          <Heading level={1}>Know where your money goes</Heading>
          <Text color="secondary" size="lg" justify="center" display="block">
            Plata Up brings your accounts, spending and budgets together so you can see where you stand.
          </Text>
          <HStack gap={1}>
            <Button label="Sign up" variant="primary" href="/signup" />
            <Button label="Log in" variant="ghost" href="/login" />
          </HStack>
        </VStack>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {features.map(f => (
            <Card key={f.title} padding={3}>
              <VStack gap={1}>
                <Heading level={2}>{f.title}</Heading>
                <Text color="secondary">{f.text}</Text>
              </VStack>
            </Card>
          ))}
        </div>
        <Text color="secondary" type="supporting" justify="center" display="block">
          Plata Up is an informational tool, not a bank, and does not give financial advice.
        </Text>
      </VStack>
    </main>
  );
}
