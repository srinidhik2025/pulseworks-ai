import { useEffect, useState } from 'react';
import { Save, Settings } from 'lucide-react';

export default function SettingsPage({ settings, error, onSave }) {
  const [values, setValues] = useState(settings);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setValues(settings);
  }, [settings]);

  function update(event) {
    const { name, value, checked, type } = event.target;
    setValues(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setNotice('');
  }

  function submit(event) {
    event.preventDefault();
    const saved = onSave(values);
    setNotice(saved ? 'Your settings have been saved in this browser.' : '');
  }

  return (
    <section className="workspace-page">
      <div className="page-heading">
        <div>
          <div className="breadcrumb">Workspace <span>/</span> Settings</div>
          <span className="eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your local workspace preferences.</p>
        </div>
      </div>

      <form className="content-panel settings-panel" onSubmit={submit}>
        <div className="panel-heading"><div><span className="eyebrow">WORKSPACE PROFILE</span><h2><Settings size={18} /> General preferences</h2></div></div>
        <p className="panel-description">These preferences are saved only in this browser. No backend account is required.</p>
        {error && <p className="field-error" role="alert">{error}</p>}
        <label className="field">Workspace name
          <input name="workspaceName" value={values.workspaceName} onChange={update} maxLength="60" required />
        </label>
        <label className="field">Your display name
          <input name="memberName" value={values.memberName} onChange={update} maxLength="40" required />
        </label>
        <label className="settings-toggle">
          <span><strong>Daily summary</strong><small>Show a daily workspace summary preference.</small></span>
          <input type="checkbox" name="dailyDigest" checked={values.dailyDigest} onChange={update} />
        </label>
        {notice && <p className="settings-notice" role="status">{notice}</p>}
        <div className="settings-actions"><button className="button-primary" type="submit"><Save size={16} /> Save settings</button></div>
      </form>
    </section>
  );
}
