import api from './api';

const normalizeScan = (scan) => {
  const populatedRole =
    scan?.jobRoleId && typeof scan.jobRoleId === 'object' ? scan.jobRoleId : null;

  return {
    id: scan.id || scan._id,
    jobRoleId: populatedRole?._id || scan.jobRoleId,
    jobTitle: populatedRole?.title || scan.jobTitle || 'Target Role',
    company: populatedRole?.company || scan.company || 'Campus Partner',
    heuristicScore: scan.heuristicScore ?? 0,
    matchedSkills: Array.isArray(scan.matchedSkills) ? scan.matchedSkills : [],
    missingSkills: Array.isArray(scan.missingSkills) ? scan.missingSkills : [],
    feedback: scan.feedback || '',
    scanType: scan.scanType || 'standard',
    atsKeywordBreakdown: Array.isArray(scan.atsKeywordBreakdown)
      ? scan.atsKeywordBreakdown
      : [],
    rewrittenBullets: Array.isArray(scan.rewrittenBullets)
      ? scan.rewrittenBullets
      : [],
    createdAt: scan.createdAt,
  };
};

/**
 * Upload a PDF resume and run heuristic skill-gap analysis against a JobRole.
 */
export const uploadResumeScan = async (
  file,
  jobRoleId,
  scanType = 'standard'
) => {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobRoleId', jobRoleId);
  formData.append('scanType', scanType);

  const response = await api.post('/scans', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });

  return normalizeScan(response.data.scan);
};

/**
 * Fetch the authenticated user's resume scan history (newest first).
 */
export const getMyScans = async () => {
  const response = await api.get('/scans/my');
  return (response.data?.items || []).map(normalizeScan);
};
