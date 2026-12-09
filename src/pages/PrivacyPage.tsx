import LegalPage from '../components/LegalPage';
import type { LegalSection } from '../components/LegalPage';

const sections: LegalSection[] = [
  { heading: 'Who we are', body: [
    'Plata Up ("we", "us") is operated by Ruben Ramirez, doing business as Plata Up, in California. Plata Up helps you see your accounts, transactions and budgets in one place. Questions about this policy: rubensaghian@gmail.com.'] },
  { heading: 'What we collect', body: [
    'Account details: your username, email address and a hashed password (we never store your password itself), plus an optional profile picture and your notification and two-step sign-in settings.',
    'Bank data: when you connect a bank, we receive account names, types, balances and transactions (merchant, amount, date and category) through Plaid. We never see or store your bank login; you enter it with Plaid.',
    'Information you add: manual accounts, budgets and any category changes you make.',
    'Technical data: a session cookie that keeps you signed in, and and standard request logs (such as IP address and time of request) that our hosting providers may keep for security and debugging.'] },
  { heading: 'How we use it', body: [
    'To provide the service: show your accounts, transactions, budgets and cash flow, sign you in, send emails you ask for (password reset, verification codes, budget notifications), and keep the service secure.',
    'We do not sell your personal information, we do not share it for advertising, and we do not use your bank data to train advertising or marketing models.'] },
  { heading: 'Who we share it with', body: [
    'Bank data partner: Plaid Technologies, Inc. connects your bank to Plata Up. We never receive your bank login; you enter it with Plaid. When you use Plaid, its handling of your data is described in the Plaid End User Privacy Policy at https://plaid.com/legal. By connecting a bank you acknowledge that policy.',
    'Service providers: companies that host our app and database and deliver our emails. They may process your data only to provide their service to us. If we start charging for Plata Up, payment processors will be added here.',    'We may disclose information if required by law, or to protect the rights and safety of users and Plata Up.'] },
  { heading: 'Cookies', body: [
    'We use one first-party cookie, SESSION, that keeps you signed in. It is strictly necessary for the service. We do not use advertising or analytics cookies.'] },
  { heading: 'How long we keep it', body: [
    'We keep your data while your account is open. You can disconnect a bank at any time, which revokes our access at Plaid and deletes that connection with its accounts and transactions. You can delete your account from Profile; that removes your account and its data. We do not currently keep separate backups. If we add them, deleted data will be removed from backups within 35 days.'] },
  { heading: 'Your choices and rights', body: [
    'You can view and correct your information in the app, disconnect banks, and delete your account. Depending on where you live (for example California), you may also have the right to know what we hold, to get a copy, to correct or delete it, and not to be discriminated against for using these rights. Email rubensaghian@gmail.com and we will respond within the time the law requires.'] },
  { heading: 'Security', body: [
    'Passwords are hashed, connections use HTTPS, session cookies are HTTP-only, and you can turn on two-step sign-in. No system is perfectly secure. If a breach affects you, we will notify you as the law requires.'] },
  { heading: 'Children', body: ['Plata Up is not for anyone under 18, and we do not knowingly collect information from them.'] },
  { heading: 'Changes', body: ['If we change this policy in a meaningful way, we will update the date above and, where appropriate, tell you in the app or by email.'] },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" updated="December 8, 2026" sections={sections} />;
}
