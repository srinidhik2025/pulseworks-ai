import { useEffect, useState } from 'react';
import { Activity, ShieldCheck, X } from 'lucide-react';

export default function SystemBanner() {
  const [time, setTime] = useState(new Date());
  const [visible, setVisible] = useState(true);
  const environment = import.meta.env.VITE_ENVIRONMENT || 'development';
  const appName = import.meta.env.VITE_APP_NAME || 'PulseWorks AI';

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!visible) return null;
  return (
    <div className="system-banner">
      <div className="banner-left"><span className="live-dot" /><Activity size={15} />
        <span><strong>{appName}</strong> system operational</span>
        <span className="banner-divider" />
        <span className="environment">{environment.toUpperCase()}</span>
      </div>
      <div className="banner-right"><ShieldCheck size={15} /><span>Workspace protected</span>
        <span className="banner-time">{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        <button className="banner-close" onClick={() => setVisible(false)} aria-label="Dismiss banner"><X size={15} /></button>
      </div>
    </div>
  );
}
