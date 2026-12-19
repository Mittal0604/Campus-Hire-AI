import api from './api';

export const getAdminAnalytics = async () => {
  const response = await api.get('/admin/analytics');
  return response.data;
};

export const getRegisteredStudents = async ({
  page = 1,
  limit = 10,
  search = '',
  sortBy = 'newest',
} = {}) => {
  const response = await api.get('/admin/students', {
    params: { page, limit, search, sortBy },
  });
  return response.data;
};

export const promoteStudentToAdmin = async (studentId) => {
  const response = await api.patch(`/admin/students/${studentId}/role`, {
    role: 'admin',
  });
  return response.data;
};

export const getAdminJobs = async ({
  page = 1,
  limit = 20,
  search = '',
  sortBy = 'newest',
  status = 'all',
} = {}) => {
  const response = await api.get('/admin/jobs', {
    params: { page, limit, search, sortBy, status },
  });

  return {
    items: (response.data?.items || []).map((job) => ({
      ...job,
      id: job.id || job._id,
      location: job.location || 'Remote / Hybrid',
      ctc: job.ctc || 'Competitive',
      experienceLevel: job.experienceLevel || 'Fresher',
      requiredSkills: Array.isArray(job.requiredSkills) ? job.requiredSkills : [],
    })),
    pagination: response.data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
  };
};
