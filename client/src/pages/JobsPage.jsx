import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Loader } from '../components/ui/Loader';
import { getJobs } from '../services/jobService';

const PAGE_LIMIT = 6;

export const JobsPage = () => {
  const [jobsState, setJobsState] = useState({
    items: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    loading: true,
    error: '',
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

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
        error: err.message || 'Failed to load active job roles.',
      }));
    }
  }, [page, search, sortBy]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campus Job Roles</h1>
          <p className="text-sm text-slate-600">
            Browse active openings and launch a resume skill-gap scan or mock interview.
          </p>
        </div>

        <Link
          to="/resume-scanner"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          Open Resume Scanner
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="jobs-page-search" className="sr-only">
            Search job roles
          </label>
          <input
            id="jobs-page-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, company, or required skill..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="sm:w-52">
          <label htmlFor="jobs-page-sort" className="sr-only">
            Sort job roles
          </label>
          <select
            id="jobs-page-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="newest">Newest First</option>
            <option value="company_asc">Company (A–Z)</option>
            <option value="title_asc">Role Title (A–Z)</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      <ErrorBanner message={jobsState.error} onRetry={loadJobs} />

      {jobsState.loading ? (
        <Loader variant="skeleton" rows={4} label="Loading campus job roles..." />
      ) : jobsState.items.length === 0 ? (
        <EmptyState
          title="No active job roles found"
          subtitle={
            search
              ? 'Try clearing your search filter to see all active campus openings.'
              : 'No active job roles have been published yet.'
          }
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
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobsState.items.map((job) => (
              <article
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-indigo-600">
                        {job.company}
                      </p>
                      <h2 className="text-base font-bold text-slate-900">{job.title}</h2>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      {job.ctc}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    {job.location} • {job.experienceLevel}
                  </p>

                  <p className="text-sm text-slate-600 line-clamp-3">
                    {job.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Link
                    to={`/resume-scanner?roleId=${job.id}`}
                    className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    Scan Resume
                  </Link>
                  <Link
                    to={`/mock-interview?roleId=${job.id}`}
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                  >
                    Interview
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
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
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= jobsState.pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(jobsState.pagination.totalPages, p + 1))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
