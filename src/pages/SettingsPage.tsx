import { useEffect, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Selector } from '@astryxdesign/core/Selector';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { VStack } from '@astryxdesign/core/VStack';
import Page from '../components/Page';
import { frequencyLabels, getNotificationSettings, updateNotificationSettings } from '../api/settings';
import { setThemeMode, useThemeMode } from '../themeMode';
import type { ThemeMode } from '@astryxdesign/core/theme';
import type { NotificationFrequency, NotificationSettings } from '../api/settings';

export default function SettingsPage() {
    const toast = useToast();
    const themeMode = useThemeMode();
    const [settings, setSettings] = useState<NotificationSettings | null>(null);
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        getNotificationSettings(controller.signal)
            .then(setSettings)
            .catch(e => {
                if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load your settings.');
            });
        return () => controller.abort();
    }, []);

    async function handleSave() {
        if (!settings) return;
        setError('');
        setIsSaving(true);
        try {
            setSettings(await updateNotificationSettings(settings));
            toast({ body: 'Settings saved' });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not save your settings.');
        } finally {
            setIsSaving(false);
        }
    }

    const thresholdValid = settings !== null && Number.isInteger(settings.alertThresholdPercent)
        && settings.alertThresholdPercent >= 1 && settings.alertThresholdPercent <= 100;

    return (
        <Page title="Settings" subtitle="Choose how Plata Up looks and when it emails you about your budgets." width={640}>
            {error && <Banner status="error" title={error} />}
            <Card padding={4}>
                <VStack gap={3}>
                    <Heading level={2}>Appearance</Heading>
                    <Selector label="Theme" width="100%" value={themeMode}
                        options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
                        onChange={value => value && setThemeMode(value as ThemeMode)} />
                </VStack>
            </Card>
            <Card padding={4}>
                <VStack gap={3}>
                    <Heading level={2}>Budget alerts</Heading>
                    {settings ? <>
                        <Switch label="Email me about budgets" value={settings.notificationsEnabled}
                            onChange={value => setSettings({ ...settings, notificationsEnabled: value })} />
                        <TextInput label="Alert at (% of budget)" inputMode="numeric" width={240}
                            value={String(settings.alertThresholdPercent)} isDisabled={!settings.notificationsEnabled}
                            description="We email you when spending reaches this share of a budget."
                            status={thresholdValid ? undefined : { type: 'error', message: 'Enter a whole number from 1 to 100.' }}
                            onChange={value => setSettings({ ...settings, alertThresholdPercent: Number(value) })} />
                        <Selector label="After going over budget" isDisabled={!settings.notificationsEnabled} width="100%"
                            value={settings.notificationFrequency}
                            options={Object.entries(frequencyLabels).map(([value, label]) => ({ value, label }))}
                            onChange={value => value && setSettings({ ...settings, notificationFrequency: value as NotificationFrequency })} />
                        <div><Button label="Save" variant="primary" isLoading={isSaving} isDisabled={!thresholdValid} onClick={handleSave} /></div>
                    </> : !error && <Skeleton width="100%" height={160} />}
                </VStack>
            </Card>
        </Page>
    );
}
