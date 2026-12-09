import { HStack } from '@astryxdesign/core/HStack';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';

export default function LegalFooter() {
  return (
    <footer style={{ padding: '24px 16px 32px' }}>
      <HStack gap={3} justify="center" wrap="wrap">
        <Text color="secondary">© Plata Up</Text>
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/terms">Terms of Service</Link>
      </HStack>
    </footer>
  );
}
