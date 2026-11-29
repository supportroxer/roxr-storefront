import { useEffect, useState } from 'react';

export default function OfflineNotice() {
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const online = () => setOffline(false);
    const away = () => setOffline(true);
    window.addEventListener('online', online);
    window.addEventListener('offline', away);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', away);
    };
  }, []);
  return offline ? <div className="roxr-offline" role="status">You are offline. Your bag is saved; reconnect to check out.</div> : null;
}
