export async function sendLocalNotification(
  title: string,
  body: string,
  options?: {
    tag?: string;
    renotify?: boolean;
  }
): Promise<'sw' | 'window' | 'blocked'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'blocked';
  }

  if (Notification.permission !== 'granted') {
    return 'blocked';
  }

  const tag = options?.tag ?? 'stayhard-reminder';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        const swOptions: NotificationOptions & { renotify?: boolean } = {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          renotify: options?.renotify ?? true,
        };
        await reg.showNotification(title, swOptions);
        return 'sw';
      }
    }
  } catch {
    // Fall back to standard Notification API
  }

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
    return 'window';
  } catch {
    return 'blocked';
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}
