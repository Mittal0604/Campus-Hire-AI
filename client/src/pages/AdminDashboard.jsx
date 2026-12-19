import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Loader } from '../components/ui/Loader';
import {
  getAdminAnalytics,
  getAdminJobs,
  getRegisteredStudents,
  promoteStudentToAdmin,
} from '../services/adminService';
import { createJob, toggleJobStatus, updateJob } from '../services/jobService';

const INITIAL_FORM = {
  title: '',
  company: '',
  location: '',
  ctc: '',
  experienceLevel: 'Fresher',
  requiredSkills: '',
  description: '',
};

const TABS = [
  { key: 'jobs', label: 'Manage Job Roles' },
  { key: 'students', label: 'Registered Students' },
  { key: 'analytics', label: 'Batch Analytics & Skill Gaps' },
];

export const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('jobs');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  // Jobs state
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('all');
  const [togglingId, setTogglingId] = useState('');

  // Students state
  const [studentsState, setStudentsState] = useState({
    items: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    loading: true,
    error: '',
  });
  const [studentPage, setStudentPage] = useState(1);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSort, setStudentSort] = useState('newest');
  const [promotingId, setPromotingId] = useState('');

  // Create / Edit Job Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError('');
    try {
      const data = await getAdminAnalytics();
      setAnalytics(data);
    } catch (err) {
      setAnalyticsError(err.message || 'Failed to load batch analytics.');
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const data = await getAdminJobs({
        page: 1,
        limit: 50,
        search: jobSearch,
        status: jobStatusFilter,
      });
      setJobs(data.items);
    } catch (err) {
      setJobsError(err.message || 'Failed to load job roles.');
    } finally {
      setJobsLoading(false);
    }
  }, [jobSearch, jobStatusFilter]);

  const loadStudents = useCallback(async () => {
    setStudentsState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await getRegisteredStudents({
        page: studentPage,
        limit: 10,
        search: studentSearch,
        sortBy: studentSort,
      });
      setStudentsState({
        items: data.items,
        pagination: data.pagination,
        loading: false,
        error: '',
      });
    } catch (err) {
      setStudentsState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to load registered students.',
      }));
    }
  }, [studentPage, studentSearch, studentSort]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openCreateModal = () => {
    setEditingJobId(null);
    setFormValues(INITIAL_FORM);
    setFormErrors({});
    setSubmitError('');
    setIsModalOpen(true);
  };

  const openEditModal = (job) => {
    setEditingJobId(job.id);
    setFormValues({
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      ctc: job.ctc || '',
      experienceLevel: job.experienceLevel || 'Fresher',
      requiredSkills: (job.requiredSkills || []).join(', '),
      description: job.description || '',
    });
    setFormErrors({});
    setSubmitError('');
    setIsModalOpen(true);
  };

  const validateJobForm = () => {
    const errors = {};
    if (!formValues.title.trim() || formValues.title.trim().length < 2) {
      errors.title = 'Job title must be at least 2 characters.';
    }
    if (!formValues.company.trim() || formValues.company.trim().length < 2) {
      errors.company = 'Company name must be at least 2 characters.';
    }
    const parsedSkills = formValues.requiredSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedSkills.length === 0) {
      errors.requiredSkills = 'Enter at least one required skill (comma-separated).';
    }
    if (!formValues.description.trim() || formValues.description.trim().length < 10) {
      errors.description = 'Provide a job description (at least 10 characters).';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveJob = async (event) => {
    event.preventDefault();
    setSubmitError('');

    if (!validateJobForm()) {
      return;
    }

    setSubmitting(true);
    try {
      if (editingJobId) {
        await updateJob(editingJobId, formValues);
      } else {
        await createJob(formValues);
      }
      setFormValues(INITIAL_FORM);
      setFormErrors({});
      setEditingJobId(null);
      setIsModalOpen(false);
      await Promise.all([loadJobs(), loadAnalytics()]);
    } catch (err) {
      setSubmitError(err.message || 'Could not save job role.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (job) => {
    setTogglingId(job.id);
    setJobsError('');
    try {
      await toggleJobStatus(job.id, job.isActive);
      await Promise.all([loadJobs(), loadAnalytics()]);
    } catch (err) {
      setJobsError(err.message || 'Unable to update job status.');
    } finally {
      setTogglingId('');
    }
  };

  const handlePromoteStudent = async (studentId) => {
    setPromotingId(studentId);
    setStudentsState((prev) => ({ ...prev, error: '' }));
    try {
      await promoteStudentToAdmin(studentId);
      await Promise.all([loadStudents(), loadAnalytics()]);
    } catch (err) {
      setStudentsState((prev) => ({
        ...prev,
        error: err.message || 'Unable to promote student.',
      }));
    } finally {
      setPromotingId('');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            T&amp;P Placement Officer Console
          </h1>
          <p className="text-sm text-slate-600">
            Create campus Job Roles, inspect registered students, and monitor batch readiness.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors cursor-pointer"
        >
          + Create Job Role
        </button>
      </div>

      <ErrorBanner message={analyticsError} onRetry={loadAnalytics} />

      {/* Batch Readiness Summary Cards */}
      {analyticsLoading ? (
        <Loader variant="skeleton" rows={2} label="Loading batch readiness metrics..." />
      ) : (
        analytics && (
          <section
            aria-label="Batch readiness metrics"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Registered Students
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {analytics.totalStudents}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.totalAdmins} placement admin(s)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Resume Scans
              </p>
              <p className="mt-2 text-3xl font-bold text-indigo-600">
                {analytics.totalScans}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.totalInterviews} mock interviews
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Batch Avg. Heuristic Score
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-600">
                {analytics.totalScans > 0 ? `${analytics.averageHeuristicScore}%` : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.placedOrInterviewReadyPct}% of scanned students ready
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Job Roles
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {analytics.activeJobRoles}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.totalJobRoles} total published
              </p>
            </div>
          </section>
        )
      )}

      {/* Admin Section Tabs */}
      <div
        role="tablist"
        aria-label="Admin console sections"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const badgeCount =
            tab.key === 'jobs'
              ? analytics?.totalJobRoles
              : tab.key === 'students'
              ? analytics?.totalStudents
              : null;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              {typeof badgeCount === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    isActive
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Manage Job Roles */}
      {activeTab === 'jobs' && (
        <section
          aria-labelledby="manage-jobs-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="manage-jobs-heading" className="text-lg font-bold text-slate-900">
                Manage Campus Job Roles
              </h2>
              <p className="text-xs text-slate-500">
                Create new openings, edit requirements, or activate/deactivate drives.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="search"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                aria-label="Search job roles"
                placeholder="Search title, company, skill..."
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <select
                value={jobStatusFilter}
                onChange={(e) => setJobStatusFilter(e.target.value)}
                aria-label="Filter job roles by status"
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>
          </div>

          <ErrorBanner message={jobsError} onRetry={loadJobs} />

          {jobsLoading ? (
            <Loader variant="skeleton" rows={4} label="Loading campus job roles..." />
          ) : jobs.length === 0 ? (
            <EmptyState
              title="No job roles found"
              subtitle="Publish your first campus Job Role so students can view it and analyze resumes."
              actionLabel="Create Job Role"
              onAction={openCreateModal}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-3 pr-4">Role &amp; Company</th>
                    <th className="py-3 pr-4">Required Skills</th>
                    <th className="py-3 pr-4">CTC</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">{job.title}</p>
                        <p className="text-xs text-slate-600">
                          {job.company} • {job.location}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {job.requiredSkills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap text-xs font-semibold text-slate-700">
                        {job.ctc}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            job.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {job.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(job)}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === job.id}
                            onClick={() => handleToggleStatus(job)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                          >
                            {togglingId === job.id
                              ? 'Updating...'
                              : job.isActive
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Registered Students */}
      {activeTab === 'students' && (
        <section
          aria-labelledby="registered-students-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="registered-students-heading"
                className="text-lg font-bold text-slate-900"
              >
                Registered Students
              </h2>
              <p className="text-xs text-slate-500">
                View enrolled student accounts, sign-in providers, scan activity, and readiness scores.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="search"
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Search students by name or email"
                placeholder="Search name or email..."
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <select
                value={studentSort}
                onChange={(e) => {
                  setStudentSort(e.target.value);
                  setStudentPage(1);
                }}
                aria-label="Sort registered students"
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="newest">Newest Joined</option>
                <option value="oldest">Oldest Joined</option>
                <option value="name_asc">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <ErrorBanner message={studentsState.error} onRetry={loadStudents} />

          {studentsState.loading ? (
            <Loader variant="skeleton" rows={4} label="Loading registered students..." />
          ) : studentsState.items.length === 0 ? (
            <EmptyState
              title="No registered students found"
              subtitle={
                studentSearch
                  ? 'Try adjusting your search query.'
                  : 'Students will appear here as soon as they register via email or Google OAuth.'
              }
              actionLabel={studentSearch ? 'Clear Search' : undefined}
              onAction={
                studentSearch
                  ? () => {
                      setStudentSearch('');
                      setStudentPage(1);
                    }
                  : undefined
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Sign-In Method</th>
                      <th className="py-3 pr-4">Resume Scans</th>
                      <th className="py-3 pr-4">Avg. Score</th>
                      <th className="py-3 pr-4">Mock Interviews</th>
                      <th className="py-3 pr-4">Joined</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentsState.items.map((student) => (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-slate-900">{student.name}</p>
                          <p className="text-xs text-slate-500">{student.email}</p>
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                student.authProvider === 'google'
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {student.authProvider}
                            </span>
                            {student.isVerified && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                Verified
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-slate-700">
                          {student.scansCount}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-slate-700">
                          {student.avgHeuristicScore != null
                            ? `${student.avgHeuristicScore}%`
                            : '—'}
                        </td>
                        <td className="py-3.5 pr-4 text-xs font-semibold text-slate-700">
                          {student.interviewsCount}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap text-xs text-slate-500">
                          {new Date(student.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={promotingId === student.id}
                            onClick={() => handlePromoteStudent(student.id)}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                          >
                            {promotingId === student.id ? 'Promoting...' : 'Make Admin'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  Page <strong>{studentsState.pagination.page}</strong> of{' '}
                  <strong>{studentsState.pagination.totalPages}</strong> (
                  {studentsState.pagination.total} students)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={studentPage <= 1}
                    onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={studentPage >= studentsState.pagination.totalPages}
                    onClick={() =>
                      setStudentPage((p) =>
                        Math.min(studentsState.pagination.totalPages, p + 1)
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* Tab 3: Batch Analytics & Skill Gaps */}
      {activeTab === 'analytics' && analytics && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section
            aria-labelledby="skill-gaps-heading"
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
          >
            <div>
              <h2 id="skill-gaps-heading" className="text-lg font-bold text-slate-900">
                Top Batch Skill Gaps
              </h2>
              <p className="text-xs text-slate-500">
                Most frequently missing required skills across student resume scans.
              </p>
            </div>

            {analytics.topMissingSkills.length === 0 ? (
              <EmptyState
                title="No skill-gap data yet"
                subtitle="Skill gaps will populate automatically once students run resume scans."
              />
            ) : (
              <div className="space-y-4">
                {analytics.topMissingSkills.map((item) => (
                  <div key={item.skill} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">{item.skill}</span>
                      <span className="text-xs font-medium text-slate-600">
                        {item.missingCount} scan(s) ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section
            aria-labelledby="readiness-bands-heading"
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
          >
            <div>
              <h2
                id="readiness-bands-heading"
                className="text-lg font-bold text-slate-900"
              >
                Cohort Readiness Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Scanned students grouped by average heuristic resume-to-JD alignment.
              </p>
            </div>

            <div className="space-y-4 pt-1">
              {analytics.readinessBands.map((band) => {
                const denominator = analytics.scannedStudentsCount || 0;
                const pct =
                  denominator > 0 ? Math.round((band.count / denominator) * 100) : 0;
                return (
                  <div key={band.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">{band.label}</span>
                      <span className="text-xs font-semibold text-slate-600">
                        {band.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${band.colorClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Create / Edit Job Role Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="job-modal-title" className="text-lg font-bold text-slate-900">
                {editingJobId ? 'Edit Job Role' : 'Publish New Job Role'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <ErrorBanner message={submitError} />

            <form onSubmit={handleSaveJob} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="job-title" className="block text-sm font-medium text-slate-700">
                    Role Title <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="job-title"
                    type="text"
                    value={formValues.title}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g., Associate Backend Engineer"
                    className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {formErrors.title && (
                    <p role="alert" className="mt-1 text-xs text-rose-600">
                      {formErrors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="job-company" className="block text-sm font-medium text-slate-700">
                    Company <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="job-company"
                    type="text"
                    value={formValues.company}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, company: e.target.value }))
                    }
                    placeholder="e.g., Postman"
                    className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  {formErrors.company && (
                    <p role="alert" className="mt-1 text-xs text-rose-600">
                      {formErrors.company}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="job-location" className="block text-sm font-medium text-slate-700">
                    Location
                  </label>
                  <input
                    id="job-location"
                    type="text"
                    value={formValues.location}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, location: e.target.value }))
                    }
                    placeholder="e.g., Bengaluru / Hybrid"
                    className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label htmlFor="job-ctc" className="block text-sm font-medium text-slate-700">
                    CTC / Package
                  </label>
                  <input
                    id="job-ctc"
                    type="text"
                    value={formValues.ctc}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, ctc: e.target.value }))
                    }
                    placeholder="e.g., 14 LPA"
                    className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="job-skills" className="block text-sm font-medium text-slate-700">
                  Required Skills (comma-separated) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="job-skills"
                  type="text"
                  value={formValues.requiredSkills}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, requiredSkills: e.target.value }))
                  }
                  placeholder="React, Node.js, MongoDB, Docker"
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {formErrors.requiredSkills && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {formErrors.requiredSkills}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="job-description" className="block text-sm font-medium text-slate-700">
                  Job Description <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="job-description"
                  rows={3}
                  value={formValues.description}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe key responsibilities and technical expectations..."
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {formErrors.description && (
                  <p role="alert" className="mt-1 text-xs text-rose-600">
                    {formErrors.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Saving...'
                    : editingJobId
                    ? 'Save Changes'
                    : 'Publish Job Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
