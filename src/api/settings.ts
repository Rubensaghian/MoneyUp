import { getJson, patchJson } from './client';

export type NotificationFrequency = 'EVERY_TRANSACTION' | 'ONCE' | 'DAILY_DIGEST';

export type NotificationSettings = {
  notificationsEnabled: boolean;
  notificationFrequency: NotificationFrequency;
  alertThresholdPercent: number;
};

export const frequencyLabels: Record<NotificationFrequency, string> = {
  EVERY_TRANSACTION: 'Every transaction while over budget',
  ONCE: 'Once at the threshold, once when over budget',
  DAILY_DIGEST: 'At most once a day',
};

export function getNotificationSettings(signal?: AbortSignal): Promise<NotificationSettings> {
  return getJson<NotificationSettings>('/api/settings/notifications', signal);
}

export function updateNotificationSettings(input: NotificationSettings): Promise<NotificationSettings> {
  return patchJson<NotificationSettings>('/api/settings/notifications', input);
}
