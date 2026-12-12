
import { useState } from 'react';
import {
  CalendarDays,
  MoreHorizontal,
  Paperclip,
  Sparkles,
  Pencil,
  Trash2
} from 'lucide-react';

import { generateTaskSummary } from '../lib/aiSummary';
import { askAttachmentQuestion } from '../lib/taskStorage';

const statusClass = status =>
  (status || 'To Do').toLowerCase().replaceAll(' ', '-');

const initials = assignee => {
  if (!assignee) return 'NA';

  const name =
    typeof assignee === 'string'
      ? assignee
      : assignee.name || '';

  return name
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

function TaskCard({
  task,
  onEdit,
  onDelete,
  userRole = 'member'
}) {
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [documentQA, setDocumentQA] = useState({
    attachmentId: '',
    question: '',
    answer: '',
    sources: [],
    error: '',
    loading: false
  });

  // Generate AI Task Summary
  const handleGenerateSummary = async () => {
    try {
      setSummaryLoading(true);
      setSummaryError('');
      setSummary('');

      const result = await generateTaskSummary(task);
      setSummary(result);
    } catch (error) {
      setSummaryError(
        error.message || 'Unable to generate summary.'
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleAskQuestion = async (event, attachmentId) => {
    event.preventDefault();

    try {
      setDocumentQA(current => ({
        ...current,
        error: '',
        answer: '',
        sources: [],
        loading: true
      }));

      const result = await askAttachmentQuestion(
        task.id,
        attachmentId,
        documentQA.question
      );

      setDocumentQA(current => ({
        ...current,
        answer: result.answer,
        sources: result.sources || [],
        loading: false
      }));
    } catch (error) {
      setDocumentQA(current => ({
        ...current,
        error: error.message || 'Unable to answer this document question.',
        loading: false
      }));
    }
  };

  const assigneeName =
    typeof task.assignee === 'string'
      ? task.assignee
      : task.assignee?.name || 'Unassigned';

  return (
    <div className="task-card">

      {/* Task Header */}
      <div className="task-card-header">

        <span className={`task-status ${statusClass(task.status)}`}>
          {task.status || 'To Do'}
        </span>

        {/* Three Dot Menu */}
        <div className="task-menu">

          <button
            type="button"
            className="task-menu-button"
            onClick={() => setMenuOpen(previous => !previous)}
            title="Task options"
            aria-label="Task options"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={20} />
          </button>

          {menuOpen && (
            <div className="task-dropdown">

              {/* Edit available to Member and Admin */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit?.(task);
                }}
              >
                <Pencil size={15} />
                Edit Task
              </button>

              {/* Delete available only to Admin */}
              {userRole === 'admin' && (
                <button
                  type="button"
                  className="delete-option"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete?.(task);
                  }}
                >
                  <Trash2 size={15} />
                  Delete Task
                </button>
              )}

            </div>
          )}

        </div>
      </div>

      {/* Task Details */}
      <div className="task-card-body">

        <h3 className="task-title">
          {task.title}
        </h3>

        <p className="task-description">
          {task.description || 'No description provided.'}
        </p>

        {task.tag && (
          <span className="task-tag">
            {task.tag}
          </span>
        )}

      </div>

      {/* AI Task Auto-Summarizer */}
      <div className="ai-summary-section">

        <button
          type="button"
          className="ai-summary-button"
          onClick={handleGenerateSummary}
          disabled={summaryLoading}
        >
          <Sparkles size={16} />

          {summaryLoading
            ? 'Generating Summary...'
            : 'Generate AI Summary'}
        </button>

        {summaryError && (
          <p className="ai-summary-error">
            {summaryError}
          </p>
        )}

        {summary && (
          <div className="ai-summary-result">

            <strong>
              <Sparkles size={15} />
              AI Task Summary
            </strong>

            <p>{summary}</p>

          </div>
        )}

      </div>

      {/* Attachments */}
      {task.attachments?.length > 0 && (
        <div className="task-attachments">

          {task.attachments.map((attachment, index) => {

            const attachmentUrl =
              typeof attachment === 'string'
                ? attachment
                : attachment.url;

            const attachmentName =
              typeof attachment === 'string'
                ? `Attachment ${index + 1}`
                : attachment.name ||
                  attachment.originalName ||
                  `Attachment ${index + 1}`;

            const attachmentId = String(
              attachment._id || attachment.id || ''
            );
            const isDocument = [
              'application/pdf',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'text/plain'
            ].includes(attachment.mimeType);
            const isOpen = documentQA.attachmentId === attachmentId;

            return (
              <div
                key={attachmentId || index}
                className="task-attachment-item"
              >
                <a
                  href={attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="task-attachment"
                >
                  <Paperclip size={14} />
                  {attachmentName}
                </a>

                {isDocument && attachmentId && (
                  <>
                    <button
                      type="button"
                      className="document-qa-toggle"
                      onClick={() => setDocumentQA({
                        attachmentId: isOpen ? '' : attachmentId,
                        question: '',
                        answer: '',
                        sources: [],
                        error: '',
                        loading: false
                      })}
                      aria-expanded={isOpen}
                    >
                      {isOpen ? 'Close Q&A' : 'Ask questions'}
                    </button>

                    {isOpen && (
                      <div className="document-qa">
                        <form
                          onSubmit={event =>
                            handleAskQuestion(event, attachmentId)
                          }
                        >
                          <label htmlFor={`question-${task.id}-${attachmentId}`}>
                            Ask about {attachmentName}
                          </label>
                          <textarea
                            id={`question-${task.id}-${attachmentId}`}
                            value={documentQA.question}
                            onChange={event =>
                              setDocumentQA(current => ({
                                ...current,
                                question: event.target.value
                              }))
                            }
                            placeholder="Ask a question about this document..."
                            maxLength={1000}
                            required
                          />
                          <small>
                            Relevant excerpts and your question are sent to the configured AI provider.
                          </small>
                          <button
                            type="submit"
                            className="ai-summary-button"
                            disabled={
                              documentQA.loading ||
                              !documentQA.question.trim()
                            }
                          >
                            {documentQA.loading
                              ? 'Searching document...'
                              : 'Get answer'}
                          </button>
                        </form>

                        {documentQA.error && (
                          <p className="ai-summary-error" role="alert">
                            {documentQA.error}
                          </p>
                        )}

                        {documentQA.answer && (
                          <div className="ai-summary-result" aria-live="polite">
                            <strong>Answer</strong>
                            <p>{documentQA.answer}</p>
                            {documentQA.sources.length > 0 && (
                              <small>
                                Sources:{' '}
                                {documentQA.sources
                                  .map(source =>
                                    `${source.fileName}, section ${source.section}`
                                  )
                                  .join('; ')}
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}

        </div>
      )}

      {/* Task Footer */}
      <div className="task-card-footer">

        <div className="task-due-date">
          <CalendarDays size={15} />

          <span>
            {task.dueDate
              ? new Date(task.dueDate).toLocaleDateString()
              : 'No due date'}
          </span>
        </div>

        <span
          className={`task-priority ${(task.priority || 'medium').toLowerCase()}`}
        >
          {task.priority || 'Medium'}
        </span>

        <div className="task-assignee">

          <span className="assignee-avatar">
            {initials(task.assignee)}
          </span>

          <span>{assigneeName}</span>

        </div>

      </div>

    </div>
  );
}

export default TaskCard;
