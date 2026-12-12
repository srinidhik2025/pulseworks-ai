
import { useState } from 'react';
import { X, Plus, Paperclip } from 'lucide-react';
import { validateTask } from '../lib/taskSchema';

const blank = {
  title: '',
  description: '',
  priority: 'Medium',
  status: 'To do',
  dueDate: '',
  assignee: '',
  tag: ''
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
];

export default function TaskForm({ initialTask, onSubmit, onClose }) {
  const [values, setValues] = useState(() => initialTask ? {
    title: initialTask.title,
    description: initialTask.description || '',
    priority: initialTask.priority,
    status: initialTask.status,
    dueDate: initialTask.dueDate,
    assignee: initialTask.assignee,
    tag: initialTask.tag
  } : blank);

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = e => {
    setValues(current => ({
      ...current,
      [e.target.name]: e.target.value
    }));
  };

  function handleFileChange(e) {
    const file = e.target.files?.[0];

    setFileError('');
    setSelectedFile(null);

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('Only JPG, PNG, WEBP, PDF, DOCX and TXT files are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError('File size must not exceed 5 MB.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
  }

  async function submit(e) {
    e.preventDefault();

    const result = validateTask(values, {
      allowPastDueDate: initialTask?.dueDate === values.dueDate
    });

    if (!result.success) {
      setErrors(
        Object.fromEntries(
          result.error.issues.map(issue => [
            issue.path[0],
            issue.message
          ])
        )
      );
      return;
    }

    setSaving(true);
    setSubmitError('');

    try {
      await onSubmit(result.data, selectedFile);
      onClose();
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <section
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">WORKSPACE TASK</span>
            <h2 id="modal-title">
              {initialTask ? 'Edit task' : 'Create a task'}
            </h2>
            <p>Give your team a clear next step.</p>
          </div>

          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close"
            type="button"
          >
            <X />
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          <label className="field full">
            Task title
            <input
              name="title"
              value={values.title}
              onChange={update}
              placeholder="e.g. Prepare launch checklist"
              maxLength="80"
            />
            {errors.title && (
              <small className="field-error">{errors.title}</small>
            )}
          </label>

          <label className="field full">
            Description <span className="optional">OPTIONAL</span>
            <textarea
              name="description"
              value={values.description}
              onChange={update}
              placeholder="Add context, details or acceptance criteria..."
              rows="3"
              maxLength="300"
            />
            {errors.description && (
              <small className="field-error">{errors.description}</small>
            )}
          </label>

          <div className="form-grid">
            <label className="field">
              Priority
              <select name="priority" value={values.priority} onChange={update}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>

            <label className="field">
              Status
              <select name="status" value={values.status} onChange={update}>
                <option>To do</option>
                <option>In progress</option>
                <option>Review</option>
                <option>Done</option>
              </select>
            </label>

            <label className="field">
              Due date
              <input
                type="date"
                name="dueDate"
                value={values.dueDate}
                onChange={update}
                min={initialTask?.dueDate || new Date().toISOString().slice(0, 10)}
              />
              {errors.dueDate && (
                <small className="field-error">{errors.dueDate}</small>
              )}
            </label>

            <label className="field">
              Assignee
              <input
                name="assignee"
                value={values.assignee}
                onChange={update}
                placeholder="e.g. Alex Morgan"
                maxLength="30"
              />
              {errors.assignee && (
                <small className="field-error">{errors.assignee}</small>
              )}
            </label>
          </div>

          <label className="field full">
            Category
            <input
              name="tag"
              value={values.tag}
              onChange={update}
              placeholder="e.g. Engineering"
              maxLength="24"
            />
            {errors.tag && (
              <small className="field-error">{errors.tag}</small>
            )}
          </label>

          {/* Attachment upload */}
          <div className="field full">
            <label htmlFor="task-attachment">
              <Paperclip size={16} /> Task Attachment
            </label>

            <label
              htmlFor="task-attachment"
              className="button-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                padding: '10px 14px'
              }}
            >
              <Paperclip size={17} />
              Choose File
            </label>

            <input
              id="task-attachment"
              type="file"
              accept="image/jpeg,image/png,image/webp,.pdf,.docx,.txt"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />

            <small>
              Images, PDF, DOCX or TXT. Maximum file size: 5 MB.
            </small>

            {selectedFile && (
              <p>
                Selected: {selectedFile.name} (
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              </p>
            )}

            {initialTask?.attachments?.length > 0 && (
              <div>
                <strong>Existing attachments</strong>
                {initialTask.attachments.map(item => (
                  <p key={item.publicId}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {item.originalName || 'View attachment'}
                    </a>
                  </p>
                ))}
              </div>
            )}

            {fileError && (
              <small className="field-error">{fileError}</small>
            )}
          </div>

          {submitError && (
            <p className="field-error" role="alert">
              {submitError}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="button-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              className="button-primary"
              type="submit"
              disabled={saving || Boolean(fileError)}
            >
              {!initialTask && <Plus size={16} />}
              {saving
                ? 'Saving…'
                : initialTask
                  ? 'Save changes'
                  : 'Create task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
