// Custom Service Worker notification click handler for Geeta Darshan (Android & iOS PWA)
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const data = event.notification.data || {};
  const action = event.action || '';

  let targetTab = data.tab || 'today';
  let targetVerseId = data.verseId || '';

  if (action === 'ask-geeta') {
    targetTab = 'ask';
    targetVerseId = '';
  } else if (action === 'read-today') {
    targetTab = 'today';
  }

  const params = new URLSearchParams();
  params.set('tab', targetTab);
  if (targetTab === 'today' && targetVerseId && action === 'read-today') {
    params.set('verse', targetVerseId);
  }
  const targetUrl = new URL('/?' + params.toString(), self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({type: 'window', includeUncontrolled: true})
      .then(clientList => {
        for (const client of clientList) {
          if (client.url && client.url.startsWith(self.location.origin)) {
            try {
              client.postMessage({
                type: 'GEETA_NOTIFICATION_NAVIGATE',
                tab: targetTab,
                verseId: targetTab === 'today' && action === 'read-today' ? targetVerseId : '',
              });
            } catch {
              // Ignore postMessage errors
            }
            if ('focus' in client) {
              return client.focus();
            }
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});
