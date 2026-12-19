import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const UnauthorizedPage = () => {
  const { user } = useAuth();

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-16 text-center">
      <div className="rounded-2xl border border-rose-200 bg-white p-8 shadow-sm space-y-4">
        <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-700">
          403 • Forbidden
        </span>
        <h1 className="text-2xl font-bold text-slate-900">
          Access restricted for your role
        </h1>
        <p className="text-sm text-slate-600">
          Your current account ({user?.role || 'guest'}) does not have permission
          to view this page. Sign in with an authorized account or return to
          your workspace.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Back to Home
          </Link>
          {user && (
            <Link
              to={user.role === 'admin' ? '/admin' : '/student'}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Go to {user.role === 'admin' ? 'Admin Console' : 'Student Dashboard'}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
