import { Bell, Search, Menu, Sparkles } from 'lucide-react';

export default function Navbar({ onMenuClick }) {
  return (
    <header className="navbar">
      <button className="mobile-menu icon-button" onClick={onMenuClick} aria-label="Open navigation"><Menu /></button>
      <div className="brand-mark"><span className="brand-symbol"><Sparkles size={18} /></span><span>PulseWorks<span className="brand-ai"> AI</span></span></div>
      <div className="nav-search"><Search size={17} /><input placeholder="Search tasks, files, people..." aria-label="Search workspace" /><kbd>⌘ K</kbd></div>
      <div className="nav-actions"><button className="icon-button" aria-label="Notifications"><Bell size={19} /><i /></button><div className="avatar">SK</div><div className="profile-copy"><strong>Srinidhi K</strong><span>Workspace admin</span></div></div>
    </header>
  );
}
