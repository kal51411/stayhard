export async function sendLocalNotification(
  title: string,
  body: string
): Promise<'sw' | 'window' | 'blocked'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'blocked';
  }

  if (Notification.permission !== 'granted') {
    return 'blocked';
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'stayhard-reminder',
        });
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
