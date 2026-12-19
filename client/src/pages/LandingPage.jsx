import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const FEATURES = [
  {
    title: 'Heuristic Resume-to-JD Analyzer',
    description:
      'Upload your PDF resume against active campus Job Descriptions to inspect matched skills, missing competencies, and targeted improvement tips.',
    badge: 'Student Tool',
  },
  {
    title: 'Role-Based AI Mock Interviews',
    description:
      'Practice 5-turn technical interviews tailored to specific company roles with instant scoring and structured answer feedback.',
    badge: 'Interactive Practice',
  },
  {
    title: 'T&P Batch Readiness Analytics',
    description:
      'Placement officers publish JD listings, track cohort readiness bands, and pinpoint top batch-wide skill gaps for focused workshops.',
    badge: 'Admin Console',
  },
];

export const LandingPage = () => {
  const { user } = useAuth();

  const [health, setHealth] = useState({
    status: 'checking',
    timestamp: null,
    error: null,
  });

  const checkBackendHealth = useCallback(async () => {
    setHealth({ status: 'checking', timestamp: null, error: null });
    try {
      const response = await api.get('/health');
      setHealth({
        status: response.data?.status === 'ok' ? 'online' : 'degraded',
        timestamp: response.data?.timestamp || null,
        error: null,
      });
    } catch (err) {
      setHealth({
        status: 'offline',
        timestamp: null,
        error: err.message,
      });
    }
  }, []);

  useEffect(() => {
    checkBackendHealth();
  }, [checkBackendHealth]);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-14 text-white shadow-xl sm:px-12 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-cyan-500/20 blur-3xl"
        />

        <div className="relative max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
              MCA &amp; B.Tech Placement Portal
            </span>

            {/* Live /api/health Status Badge */}
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/90 px-3 py-1 text-xs font-medium text-slate-200"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  health.status === 'online'
                    ? 'bg-emerald-400'
                    : health.status === 'checking'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-400'
                }`}
              />
              <span>
                API /health:{' '}
                {health.status === 'online'
                  ? 'Connected'
                  : health.status === 'checking'
                  ? 'Checking...'
                  : 'Offline'}
              </span>
              {health.status === 'offline' && (
                <button
                  type="button"
                  onClick={checkBackendHealth}
                  className="ml-1 underline text-indigo-300 hover:text-indigo-200 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Prepare smarter for campus placements with{' '}
            <span className="text-indigo-400">CampusHire AI</span>
          </h1>

          <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
            Benchmark your resume against real campus Job Descriptions, uncover
            technical skill gaps early, and practice structured mock interviews
            built for students and Training &amp; Placement teams.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/student'}
                className="inline-flex items-center rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition-colors"
              >
                Go to {user.role === 'admin' ? 'Admin Console' : 'Student Dashboard'}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center rounded-xl border border-slate-600 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 transition-colors"
                >
                  Create Student Account
                </Link>
              </>
            )}
          </div>

          {health.timestamp && (
            <p className="text-xs text-slate-400">
              Last backend heartbeat: {new Date(health.timestamp).toLocaleString()}
            </p>
          )}
        </div>
      </section>

      {/* Key Features */}
      <section aria-labelledby="features-heading" className="space-y-6">
        <div className="max-w-2xl">
          <h2 id="features-heading" className="text-2xl font-bold text-slate-900">
            Built for both students and placement cells
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            End-to-end campus placement workflow from JD publishing to resume
            readiness and mock interview coaching.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="space-y-3">
                <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  {feature.badge}
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
