import LegalPage from '../components/LegalPage';
import type { LegalSection } from '../components/LegalPage';

const sections: LegalSection[] = [
  { heading: 'Agreement', body: [
    'By creating an account or using Plata Up you agree to these Terms and to our Privacy Policy. If you do not agree, do not use Plata Up. You must be at least 18.'] },
  { heading: 'What Plata Up is', body: [
    'Plata Up is a tool for tracking your accounts, transactions and budgets. It is not a bank, and it does not move money, hold funds or give financial, tax, investment or legal advice. Budgets, pace indicators and summaries are informational. You make your own financial decisions.'] },
  { heading: 'Bank connections and accuracy', body: [
    'Bank data comes from Plaid and your financial institutions and can be delayed, incomplete, miscategorized or wrong. Always check your bank for official balances and transactions. By connecting a bank you authorize us and Plaid to access and retrieve your account data on your behalf, until you disconnect it.'] },
  { heading: 'Your account', body: [
    'Keep your login details secret and tell us at once if you think someone else has accessed your account. You are responsible for activity under your account. Give us accurate information.'] },
  { heading: 'Acceptable use', body: [
    'Do not break the law, try to access other people\'s data, probe or disrupt the service, scrape it, or use it to build a competing product.'] },
  { heading: 'Your data', body: [
    'You keep ownership of your data. You give us permission to process it only to run Plata Up for you, as described in the Privacy Policy.'] },
  { heading: 'Ending your account', body: [
    'You can delete your account any time from Profile. We may suspend or end accounts that break these Terms or put the service at risk.'] },
  { heading: 'No warranty and limits on liability', body: [
    'Plata Up is provided "as is" and "as available", without warranties of any kind, to the fullest extent the law allows. To that extent, we are not liable for indirect or consequential losses, or for losses from decisions you make using Plata Up, and our total liability is limited to [AMOUNT / what you paid us in the last 12 months]. Some places do not allow these limits, so they may not apply to you. [LAWYER: review, including any arbitration or class-action waiver.]'] },
  { heading: 'Changes and governing law', body: [
    'We may update these Terms; if the change is material we will tell you, and continued use means you accept it. These Terms are governed by the laws of [STATE], without regard to conflict-of-law rules.'] },
  { heading: 'Contact', body: ['[COMPANY LEGAL NAME], [CONTACT EMAIL].'] },
];

export default function TermsPage() {
  return <LegalPage title="Terms of Service" updated="[DATE]" sections={sections} />;
}
