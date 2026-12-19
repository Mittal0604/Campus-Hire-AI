import api from './api';

const normalizeJob = (job) => ({
  ...job,
  id: job.id || job._id,
  location: job.location || 'Remote / Hybrid',
  ctc: job.ctc || 'Competitive',
  experienceLevel: job.experienceLevel || 'Fresher',
  requiredSkills: Array.isArray(job.requiredSkills) ? job.requiredSkills : [],
});

const parseSkills = (rawSkills) =>
  Array.isArray(rawSkills)
    ? rawSkills.map((s) => String(s).trim()).filter(Boolean)
    : String(rawSkills || '')
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean);

/**
 * Fetch paginated, searchable, sortable active job roles from the API.
 */
export const getJobs = async ({
  page = 1,
  limit = 5,
  search = '',
  sortBy = 'newest',
} = {}) => {
  const response = await api.get('/jobs', {
    params: { page, limit, search, sortBy },
  });

  return {
    items: (response.data?.items || []).map(normalizeJob),
    pagination: response.data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
  };
};

/**
 * Look up a single job role by ID from active listings.
 */
export const getJobById = async (jobId) => {
  const { items } = await getJobs({ page: 1, limit: 50 });
  const found = items.find((item) => item.id === jobId);
  if (!found) {
    throw new Error('Job role not found.');
  }
  return found;
};

/**
 * Create a new job role (Admin).
 */
export const createJob = async (payload) => {
  const body = {
    title: payload.title.trim(),
    company: payload.company.trim(),
    ...(payload.location?.trim() ? { location: payload.location.trim() } : {}),
    ...(payload.ctc?.trim() ? { ctc: payload.ctc.trim() } : {}),
    ...(payload.experienceLevel?.trim()
      ? { experienceLevel: payload.experienceLevel.trim() }
      : {}),
    description: payload.description.trim(),
    requiredSkills: parseSkills(payload.requiredSkills),
  };

  const response = await api.post('/jobs', body);
  return normalizeJob(response.data.job);
};

/**
 * Update an existing job role (Admin).
 */
export const updateJob = async (jobId, payload) => {
  const body = {
    ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
    ...(payload.company !== undefined ? { company: payload.company.trim() } : {}),
    ...(payload.location !== undefined
      ? { location: payload.location.trim() }
      : {}),
    ...(payload.ctc !== undefined ? { ctc: payload.ctc.trim() } : {}),
    ...(payload.experienceLevel !== undefined
      ? { experienceLevel: payload.experienceLevel.trim() }
      : {}),
    ...(payload.description !== undefined
      ? { description: payload.description.trim() }
      : {}),
    ...(payload.requiredSkills !== undefined
      ? { requiredSkills: parseSkills(payload.requiredSkills) }
      : {}),
    ...(typeof payload.isActive === 'boolean'
      ? { isActive: payload.isActive }
      : {}),
  };

  const response = await api.patch(`/jobs/${jobId}`, body);
  return normalizeJob(response.data.job);
};

/**
 * Toggle job role active status (Admin).
 */
export const toggleJobStatus = async (jobId, currentIsActive) => {
  if (currentIsActive) {
    const response = await api.delete(`/jobs/${jobId}`);
    return normalizeJob(response.data.job);
  }
  return updateJob(jobId, { isActive: true });
};
