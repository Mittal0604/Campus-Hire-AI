import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { GoogleAuthButton } from '../components/ui/GoogleAuthButton';
import { Loader } from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';

export const LoginPage = () => {
  const { user, loading, submitting, loginWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [portal, setPortal] = useState(() =>
    searchParams.get('role') === 'admin' ? 'admin' : 'student'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(() => searchParams.get('error') || '');

  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError) {
      setSubmitError(oauthError);
    }
  }, [searchParams]);

  const getRedirectPath = (role) => {
    const requested = location.state?.from?.pathname;
    if (requested && requested !== '/login' && requested !== '/register') {
      if (role === 'admin' && requested.startsWith('/admin')) return requested;
      if (role === 'student' && !requested.startsWith('/admin')) return requested;
    }
    return role === 'admin' ? '/admin' : '/student';
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader label="Checking session..." size="lg" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={getRedirectPath(user.role)} replace />;
  }

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    if (!validate()) {
      return;
    }

    try {
      const signedInUser = await loginWithEmail({ email, password, portal });
      navigate(getRedirectPath(signedInUser.role), { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Unable to sign in.');
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-5 space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">
            {portal === 'admin' ? 'Admin Portal Sign In' : 'Sign in to CampusHire AI'}
          </h1>
          <p className="text-sm text-slate-600">
            {portal === 'admin'
              ? 'Sign in with your Placement Officer (Admin) credentials.'
              : 'Access your placement readiness dashboard with your account or Google.'}
          </p>
        </div>

        {/* Role Portal Selector */}
        <div
          role="tablist"
          aria-label="Account login type"
          className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={portal === 'student'}
            onClick={() => {
              setPortal('student');
              setSubmitError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              portal === 'student'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portal === 'admin'}
            onClick={() => {
              setPortal('admin');
              setSubmitError('');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              portal === 'admin'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Admin Login
          </button>
        </div>

        <ErrorBanner message={submitError} className="mb-5" />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email Address <span className="text-rose-600">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              placeholder={
                portal === 'admin' ? 'admin@campushire.edu' : 'student@college.edu'
              }
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.email && (
              <p id="login-email-error" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password <span className="text-rose-600">*</span>
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              placeholder="••••••••"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.password && (
              <p id="login-password-error" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Signing in...'
              : portal === 'admin'
              ? 'Sign In as Admin'
              : 'Sign In'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Or continue with
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <GoogleAuthButton onClick={loginWithGoogle} disabled={submitting} />

        <p className="mt-6 text-center text-sm text-slate-600">
          {portal === 'admin' ? (
            <>
              Need to create an Admin account?{' '}
              <Link
                to="/register?role=admin"
                className="font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Register with invite code
              </Link>
            </>
          ) : (
            <>
              New to CampusHire AI?{' '}
              <Link
                to="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
};
