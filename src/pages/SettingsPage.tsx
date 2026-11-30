import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { frequencyLabels, getNotificationSettings, updateNotificationSettings } from '../api/settings';
import type { NotificationFrequency, NotificationSettings } from '../api/settings';

export default function SettingsPage() {
    const [settings, setSettings] = useState<NotificationSettings | null>(null);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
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
        setSaved(false);
        setIsSaving(true);
        try {
            setSettings(await updateNotificationSettings(settings));
            setSaved(true);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not save your settings.');
        } finally {
            setIsSaving(false);
        }
    }

    const thresholdValid = settings !== null && Number.isInteger(settings.alertThresholdPercent)
        && settings.alertThresholdPercent >= 1 && settings.alertThresholdPercent <= 100;

    return (
        <Container maxWidth="sm" sx={{ py: 4 }}>
            <Paper variant="outlined" sx={{ p: 3 }}>
                <Stack spacing={2.5}>
                    <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>Budget alerts</Typography>
                    {error && <Alert severity="error">{error}</Alert>}
                    {saved && <Alert severity="success">Settings saved.</Alert>}
                    {settings && <>
                        <FormControlLabel label="Email me about budgets"
                            control={<Switch checked={settings.notificationsEnabled}
                                onChange={e => setSettings({ ...settings, notificationsEnabled: e.target.checked })} />} />
                        <TextField label="Alert at (% of budget)" type="number" value={settings.alertThresholdPercent}
                            slotProps={{ htmlInput: { min: 1, max: 100 } }}
                            error={!thresholdValid} helperText={thresholdValid ? ' ' : 'Enter a whole number from 1 to 100.'}
                            onChange={e => setSettings({ ...settings, alertThresholdPercent: Number(e.target.value) })} />
                        <TextField select label="After going over budget" value={settings.notificationFrequency}
                            onChange={e => setSettings({ ...settings, notificationFrequency: e.target.value as NotificationFrequency })}>
                            {Object.entries(frequencyLabels).map(([value, label]) =>
                                <MenuItem key={value} value={value}>{label}</MenuItem>)}
                        </TextField>
                        <Button variant="contained" color="success" disabled={isSaving || !thresholdValid} onClick={handleSave}
                            sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
                            {isSaving ? 'Saving…' : 'Save'}
                        </Button>
                    </>}
                </Stack>
            </Paper>
        </Container>
    );
}
