import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { validateTask } from '../lib/taskSchema';

const blank = { title: '', description: '', priority: 'Medium', status: 'To do', dueDate: '', assignee: '', tag: '' };
export default function TaskForm({ onCreate, onClose }) {
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const update = e => setValues(current => ({ ...current, [e.target.name]: e.target.value }));
  function submit(e) {
    e.preventDefault();
    const result = validateTask(values);
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map(issue => [issue.path[0], issue.message])));
      return;
    }
    onCreate({ ...result.data, id: crypto.randomUUID(), assignee: result.data.assignee.slice(0, 2).toUpperCase() });
    setValues(blank); setErrors({}); onClose();
  }
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading"><div><span className="eyebrow">WORKSPACE TASK</span><h2 id="modal-title">Create a task</h2><p>Give your team a clear next step.</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X /></button></div>
        <form onSubmit={submit} noValidate>
          <label className="field full">Task title<input name="title" value={values.title} onChange={update} placeholder="e.g. Prepare launch checklist" maxLength="80" />{errors.title && <small className="field-error">{errors.title}</small>}</label>
          <label className="field full">Description <span className="optional">OPTIONAL</span><textarea name="description" value={values.description} onChange={update} placeholder="Add context, details or acceptance criteria..." rows="3" maxLength="300" />{errors.description && <small className="field-error">{errors.description}</small>}</label>
          <div className="form-grid">
            <label className="field">Priority<select name="priority" value={values.priority} onChange={update}><option>Low</option><option>Medium</option><option>High</option></select></label>
            <label className="field">Status<select name="status" value={values.status} onChange={update}><option>To do</option><option>In progress</option><option>Review</option><option>Done</option></select></label>
            <label className="field">Due date<input type="date" name="dueDate" value={values.dueDate} onChange={update} min={new Date().toISOString().slice(0,10)} />{errors.dueDate && <small className="field-error">{errors.dueDate}</small>}</label>
            <label className="field">Assignee<input name="assignee" value={values.assignee} onChange={update} placeholder="e.g. Alex Morgan" maxLength="30" />{errors.assignee && <small className="field-error">{errors.assignee}</small>}</label>
          </div>
          <label className="field full">Category<input name="tag" value={values.tag} onChange={update} placeholder="e.g. Engineering" maxLength="24" />{errors.tag && <small className="field-error">{errors.tag}</small>}</label>
          <div className="modal-actions"><button type="button" className="button-secondary" onClick={onClose}>Cancel</button><button className="button-primary" type="submit"><Plus size={16} /> Create task</button></div>
        </form>
      </section>
    </div>
  );
}
