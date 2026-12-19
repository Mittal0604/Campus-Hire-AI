import api from './api';

const normalizeSession = (session) => {
  const populatedRole =
    session?.jobRoleId && typeof session.jobRoleId === 'object'
      ? session.jobRoleId
      : null;

  return {
    id: session.id || session._id,
    jobRoleId: populatedRole?._id || session.jobRoleId,
    jobTitle: populatedRole?.title || session.jobTitle || 'Target Role',
    company: populatedRole?.company || session.company || 'Campus Partner',
    requiredSkills: populatedRole?.requiredSkills || [],
    status: session.status || 'in_progress',
    turns: Array.isArray(session.turns) ? session.turns : [],
    overallScore: session.overallScore ?? 0,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
};

export const startInterview = async (jobRoleId) => {
  const response = await api.post('/interviews', { jobRoleId }, { timeout: 30000 });
  return normalizeSession(response.data.session);
};

export const submitAnswer = async (sessionId, answer) => {
  const response = await api.post(
    `/interviews/${sessionId}/answer`,
    { answer },
    { timeout: 30000 }
  );
  return normalizeSession(response.data.session);
};

export const getMyInterviews = async () => {
  const response = await api.get('/interviews/my');
  return (response.data?.items || []).map(normalizeSession);
};

export const getInterviewById = async (sessionId) => {
  const response = await api.get(`/interviews/${sessionId}`);
  return normalizeSession(response.data.session);
};
