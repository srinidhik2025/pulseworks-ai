
const API_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/tasks`;

// Convert MongoDB task response into frontend task format
function formatTask(task) {
  return {
    ...task,
    id: task._id || task.id,
    dueDate: task.dueDate
      ? new Date(task.dueDate).toISOString().slice(0, 10)
      : '',
    attachments: task.attachments || []
  };
}

// Get all tasks
export async function getTasks() {
  const response = await fetch(API_URL, {
    credentials: 'include'
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to load tasks');
  }

  return result.data.map(formatTask);
}

// Create task
export async function createTask(task) {
  const response = await fetch(API_URL, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(task)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to create task');
  }

  return formatTask(result.data);
}

// Update task
export async function updateTask(id, task) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(task)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to update task');
  }

  return formatTask(result.data);
}

// Delete task
export async function deleteTask(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
    credentials: 'include'
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to delete task');
  }

  return result;
}

// Upload task attachment
export async function uploadTaskAttachment(taskId, file) {
  const formData = new FormData();
  formData.append('attachment', file);

  const response = await fetch(
    `${API_URL}/${taskId}/attachments`,
    {
      method: 'POST',
      credentials: 'include',
      body: formData
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Attachment upload failed');
  }

  return result.data;
}

export async function askAttachmentQuestion(taskId, attachmentId, question) {
  const response = await fetch(
    `${API_URL}/${taskId}/attachments/${attachmentId}/questions`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question })
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Unable to answer the document question');
  }

  return result.data;
}
