
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export async function generateTaskSummary(task) {
  const response = await fetch(`${API_URL}/ai/summarize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({
      title: task.title,
      description: task.description || ''
    })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Unable to generate task summary.'
    );
  }

  return result.data.summary;
}
