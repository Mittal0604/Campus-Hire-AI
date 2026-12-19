import JobRole from '../models/JobRole.js';

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  company_asc: { company: 1, createdAt: -1 },
  title_asc: { title: 1, createdAt: -1 },
};

export const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Shared paginated JobRole query helper used by public and admin endpoints.
 */
export const queryJobRoles = async ({
  page = 1,
  limit = 10,
  search = '',
  sortBy = 'newest',
  status = 'active',
} = {}) => {
  const filter = {};

  if (status === 'active') {
    filter.isActive = true;
  } else if (status === 'inactive') {
    filter.isActive = false;
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: pattern },
      { company: pattern },
      { location: pattern },
      { requiredSkills: pattern },
    ];
  }

  const sort = SORT_OPTIONS[sortBy] || SORT_OPTIONS.newest;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    JobRole.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'name email role'),
    JobRole.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};
