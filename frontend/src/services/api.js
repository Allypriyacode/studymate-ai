const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function postJson(path, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Could not reach the StudyMate backend. Check that the server is running and accessible.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The StudyMate backend returned an unreadable response.');
  }

  if (!response.ok || !result?.success) {
    throw new Error(result?.error?.message || `The request failed with status ${response.status}.`);
  }

  return result.data;
}

export async function explainTopic({ subject, topic, level }) {
  const data = await postJson('/api/explain', {
    topic,
    context: `Subject: ${subject}\nExplanation level: ${level}`,
  });
  if (typeof data?.explanation !== 'string' || !data.explanation.trim()) {
    throw new Error('The backend did not return an explanation. Please try again.');
  }
  return data.explanation.trim();
}

export async function generateNotes({ text, subject, topic }) {
  const data = await postJson('/api/notes', { text, subject, topic });
  if (typeof data?.notes !== 'string' || !data.notes.trim()) {
    throw new Error('The backend did not return revision notes. Please try again.');
  }
  return data.notes.trim();
}

export async function generateStudyPlan({ goals, context, availableHoursPerDay, durationDays }) {
  const data = await postJson('/api/study-plan', {
    goals,
    context,
    availableHoursPerDay,
    durationDays,
  });
  if (!data?.studyPlan || typeof data.studyPlan !== 'object' || !Array.isArray(data.studyPlan.days)) {
    throw new Error('The backend did not return a structured study plan. Please try again.');
  }
  return data.studyPlan;
}
