import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Loader } from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';
import { getJobs } from '../services/jobService';
import { getMyScans, uploadResumeScan } from '../services/scanService';

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const PAGE_LIMIT = 5;

export const StudentDashboard = () => {
  const { user } = useAuth();

  // Job roles table state
  const [jobsState, setJobsState] = useState({
    items: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    loading: true,
    error: '',
  });
  const [allActiveJobs, setAllActiveJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Resume scans state
  const [scansState, setScansState] = useState({
    items: [],
    loading: true,
    error: '',
  });

  // Heuristic analyzer form state
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [analyzerError, setAnalyzerError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [activeScan, setActiveScan] = useState(null);

  const loadJobs = useCallback(async () => {
    setJobsState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await getJobs({
        page,
        limit: PAGE_LIMIT,
        search,
        sortBy,
      });
      setJobsState({
        items: data.items,
        pagination: data.pagination,
        loading: false,
        error: '',
      });
    } catch (err) {
      setJobsState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to load job roles.',
      }));
    }
  }, [page, search, sortBy]);

  const loadAllActiveRoles = useCallback(async () => {
    try {
      const data = await getJobs({ page: 1, limit: 50, sortBy: 'newest' });
      setAllActiveJobs(data.items);
      if (data.items.length > 0) {
        setSelectedRoleId((current) => current || data.items[0].id);
      }
    } catch {
      // Handled by main jobs table error banner
    }
  }, []);

  const loadScans = useCallback(async () => {
    setScansState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const items = await getMyScans();
      setScansState({ items, loading: false, error: '' });
      if (items.length > 0) {
        setActiveScan((current) => current || items[0]);
      }
    } catch (err) {
      setScansState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to load resume scans.',
      }));
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    loadAllActiveRoles();
    loadScans();
  }, [loadAllActiveRoles, loadScans]);

  const stats = useMemo(() => {
    const totalScans = scansState.items.length;
    const avgScore =
      totalScans > 0
        ? Math.round(
            scansState.items.reduce((sum, s) => sum + s.heuristicScore, 0) /
              totalScans
          )
        : 0;
    const bestScore =
      totalScans > 0
        ? Math.max(...scansState.items.map((s) => s.heuristicScore))
        : 0;

    return {
      totalScans,
      avgScore,
      bestScore,
      activeRolesCount: allActiveJobs.length,
    };
  }, [scansState.items, allActiveJobs.length]);

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleSortChange = (event) => {
    setSortBy(event.target.value);
    setPage(1);
  };

  const handleFileChange = (event) => {
    setAnalyzerError('');
    const file = event.target.files?.[0] || null;
    if (!file) {
      setResumeFile(null);
      return;
    }

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setAnalyzerError('Only PDF files are accepted for resume analysis.');
      event.target.value = '';
      setResumeFile(null);
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setAnalyzerError('Resume file must be 5MB or smaller.');
      event.target.value = '';
      setResumeFile(null);
      return;
    }

    setResumeFile(file);
  };

  const handleAnalyzeSubmit = async (event) => {
    event.preventDefault();
    setAnalyzerError('');

    if (!selectedRoleId) {
      setAnalyzerError('Select a target job role first.');
      return;
    }

    if (!resumeFile) {
      setAnalyzerError('Please choose a PDF resume file (<= 5MB).');
      return;
    }

    setAnalyzing(true);
    try {
      const createdScan = await uploadResumeScan(resumeFile, selectedRoleId);
      setScansState((prev) => ({
        ...prev,
        items: [createdScan, ...prev.items],
      }));
      setActiveScan(createdScan);
      setResumeFile(null);
    } catch (err) {
      setAnalyzerError(err.message || 'Resume analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="text-sm text-slate-600">
            Explore campus job roles, run heuristic resume checks, and practice
            role-specific mock interviews.
          </p>
        </div>
        <Link
          to="/mock-interview"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          Launch Mock Interview
        </Link>
      </div>

      {/* Overview Stat Cards */}
      <section aria-label="Placement readiness overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Resume Scans Completed
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{stats.totalScans}</p>
          <p className="mt-1 text-xs text-slate-500">Across targeted JDs</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Avg. Heuristic Score
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">
            {stats.totalScans > 0 ? `${stats.avgScore}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Heuristic skill overlap</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Highest Role Match
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {stats.totalScans > 0 ? `${stats.bestScore}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Personal best scan</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Job Roles
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stats.activeRolesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Open for campus batch</p>
        </div>
      </section>

      {/* Main Two-Column Workspace */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Paginated, Searchable, Sortable Job Roles Table */}
        <section
          aria-labelledby="jobs-table-heading"
          className="lg:col-span-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="jobs-table-heading" className="text-lg font-bold text-slate-900">
                Active Campus Job Roles
              </h2>
              <p className="text-xs text-slate-500">
                Select a role to benchmark your resume or start a tailored mock interview.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="job-search" className="sr-only">
                Search job roles by title, company, or skill
              </label>
              <input
                id="job-search"
                type="search"
                value={search}
                onChange={handleSearchChange}
                placeholder="Search by role, company, or skill (e.g., React, Node.js)..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:w-48">
              <label htmlFor="job-sort" className="sr-only">
                Sort job roles
              </label>
              <select
                id="job-sort"
                value={sortBy}
                onChange={handleSortChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="newest">Newest First</option>
                <option value="company_asc">Company (A–Z)</option>
                <option value="title_asc">Role Title (A–Z)</option>
                <option value="applicants_desc">Most Popular</option>
              </select>
            </div>
          </div>

          <ErrorBanner message={jobsState.error} onRetry={loadJobs} />

          {jobsState.loading ? (
            <Loader variant="skeleton" rows={4} label="Loading active job roles..." />
          ) : jobsState.items.length === 0 ? (
            <EmptyState
              title="No matching job roles"
              subtitle="Try clearing your search filter to view all active campus openings."
              actionLabel={search ? 'Clear Search' : undefined}
              onAction={
                search
                  ? () => {
                      setSearch('');
                      setPage(1);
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
                      <th className="py-3 pr-4">Role &amp; Company</th>
                      <th className="py-3 pr-4">Skills</th>
                      <th className="py-3 pr-4">Package</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {jobsState.items.map((job) => {
                      const isSelected = selectedRoleId === job.id;
                      return (
                        <tr
                          key={job.id}
                          className={
                            isSelected ? 'bg-indigo-50/50' : 'hover:bg-slate-50/80'
                          }
                        >
                          <td className="py-3.5 pr-4 align-top">
                            <p className="font-semibold text-slate-900">{job.title}</p>
                            <p className="text-xs font-medium text-indigo-700">
                              {job.company} • <span className="text-slate-500">{job.location}</span>
                            </p>
                          </td>
                          <td className="py-3.5 pr-4 align-top">
                            <div className="flex flex-wrap gap-1">
                              {job.requiredSkills.slice(0, 3).map((skill) => (
                                <span
                                  key={skill}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                >
                                  {skill}
                                </span>
                              ))}
                              {job.requiredSkills.length > 3 && (
                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                                  +{job.requiredSkills.length - 3}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 align-top whitespace-nowrap text-xs font-semibold text-slate-700">
                            {job.ctc}
                          </td>
                          <td className="py-3.5 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedRoleId(job.id)}
                                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-600 text-white'
                                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {isSelected ? 'Selected' : 'Analyze'}
                              </button>
                              <Link
                                to={`/resume-scanner?roleId=${job.id}`}
                                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                Scan Resume
                              </Link>
                              <Link
                                to={`/mock-interview?roleId=${job.id}`}
                                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                Interview
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>
                  Page <strong>{jobsState.pagination.page}</strong> of{' '}
                  <strong>{jobsState.pagination.totalPages}</strong> (
                  {jobsState.pagination.total} roles)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= jobsState.pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(jobsState.pagination.totalPages, p + 1))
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

        {/* Right: Resume-to-JD Heuristic Analyzer & Scan History */}
        <section
          aria-labelledby="analyzer-heading"
          className="lg:col-span-5 space-y-6"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 space-y-4">
            <div>
              <h2 id="analyzer-heading" className="text-lg font-bold text-slate-900">
                Resume-to-JD Heuristic Analyzer
              </h2>
              <p className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                AI-generated heuristic assessment, not an official corporate ATS score.
              </p>
            </div>

            <ErrorBanner message={analyzerError} />

            <form onSubmit={handleAnalyzeSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="analyzer-role"
                  className="block text-sm font-medium text-slate-700"
                >
                  Target Job Role <span className="text-rose-600">*</span>
                </label>
                <select
                  id="analyzer-role"
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Choose a role...</option>
                  {allActiveJobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.company} — {job.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="resume-pdf"
                  className="block text-sm font-medium text-slate-700"
                >
                  Upload PDF Resume (max 5MB) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="resume-pdf"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                  className="mt-1.5 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700 cursor-pointer"
                />
                {resumeFile && (
                  <p className="mt-1 text-xs font-medium text-emerald-700">
                    Selected: {resumeFile.name} ({Math.round(resumeFile.size / 1024)} KB)
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={analyzing}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {analyzing ? 'Running Heuristic Scan...' : 'Run Heuristic Scan'}
              </button>
            </form>

            {activeScan && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Latest Result • {activeScan.company}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {activeScan.jobTitle}
                    </p>
                  </div>
                  <span className="rounded-xl bg-indigo-50 px-3 py-1.5 text-lg font-extrabold text-indigo-700">
                    {activeScan.heuristicScore}%
                  </span>
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${activeScan.heuristicScore}%` }}
                  />
                </div>

                <div className="space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">Matched Skills</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {activeScan.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {activeScan.missingSkills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-rose-700">Missing Skills</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {activeScan.missingSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-800 border border-rose-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  {activeScan.feedback}
                </p>
              </div>
            )}
          </div>

          {/* Recent Resume Scan History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900">Recent Resume Scans</h3>
            <ErrorBanner message={scansState.error} onRetry={loadScans} />

            {scansState.loading ? (
              <Loader variant="skeleton" rows={2} label="Loading scan history..." />
            ) : scansState.items.length === 0 ? (
              <EmptyState
                title="No resume scans yet"
                subtitle="Upload your PDF above to generate your first heuristic assessment."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {scansState.items.map((scan) => (
                  <li key={scan.id} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveScan(scan)}
                      className="flex w-full items-center justify-between gap-3 text-left rounded-lg p-1.5 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {scan.company} — {scan.jobTitle}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {new Date(scan.createdAt).toLocaleDateString()} • Matched{' '}
                          {scan.matchedSkills.length} skill(s)
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                        {scan.heuristicScore}%
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
