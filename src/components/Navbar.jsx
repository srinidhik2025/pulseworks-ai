import { useEffect, useRef, useState } from 'react';
import { Bell, Search, Menu, Sparkles } from 'lucide-react';

export default function Navbar({ onMenuClick, onSearchChange, memberName }) {
  const searchRef = useRef(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const initials = memberName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') setNotificationsOpen(false);
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <header className="navbar">
      <button className="mobile-menu icon-button" onClick={onMenuClick} aria-label="Open navigation"><Menu /></button>
      <div className="brand-mark"><span className="brand-symbol"><Sparkles size={18} /></span><span>PulseWorks<span className="brand-ai"> AI</span></span></div>
      <div className="nav-search"><Search size={17} /><input ref={searchRef} onChange={event => onSearchChange(event.target.value)} placeholder="Search tasks, files, people..." aria-label="Search workspace" /><kbd>⌘ K</kbd></div>
      <div className="nav-actions"><div className="notification-wrap"><button className="icon-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)}><Bell size={19} /><i /></button>{notificationsOpen && <div className="notification-popover" role="status"><strong>You’re all caught up</strong><span>No new workspace notifications.</span></div>}</div><div className="avatar" title={memberName}>{initials || 'U'}</div><div className="profile-copy"><strong>{memberName}</strong><span>Workspace member</span></div></div>
    </header>
  );
}
