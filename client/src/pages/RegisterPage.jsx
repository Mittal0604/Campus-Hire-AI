import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { GoogleAuthButton } from '../components/ui/GoogleAuthButton';
import { Loader } from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';

export const RegisterPage = () => {
  const { user, loading, submitting, registerAccount, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [role, setRole] = useState(() =>
    searchParams.get('role') === 'admin' ? 'admin' : 'student'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminInviteCode, setAdminInviteCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader label="Checking session..." size="lg" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
  }

  const validate = () => {
    const errors = {};
    if (!name.trim() || name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }

    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (role === 'admin' && !adminInviteCode.trim()) {
      errors.adminInviteCode = 'Admin invite code is required.';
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
      const createdUser = await registerAccount({
        name,
        email,
        password,
        role,
        adminInviteCode,
      });
      navigate(createdUser.role === 'admin' ? '/admin' : '/student', {
        replace: true,
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to register.');
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-5 space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">
            {role === 'admin' ? 'Create Placement Admin Account' : 'Create your student account'}
          </h1>
          <p className="text-sm text-slate-600">
            {role === 'admin'
              ? 'Enter your T&P Admin Invite Code configured on the server to register as Admin.'
              : 'Register to analyze your resume against campus JDs and practice mock interviews.'}
          </p>
        </div>

        {/* Account Type Toggle */}
        <div
          role="tablist"
          aria-label="Registration account role"
          className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={role === 'student'}
            onClick={() => {
              setRole('student');
              setSubmitError('');
              setFieldErrors({});
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              role === 'student'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student Sign Up
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'admin'}
            onClick={() => {
              setRole('admin');
              setSubmitError('');
              setFieldErrors({});
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              role === 'admin'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Admin Sign Up
          </button>
        </div>

        <ErrorBanner message={submitError} className="mb-5" />

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="register-name"
              className="block text-sm font-medium text-slate-700"
            >
              Full Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
              placeholder={role === 'admin' ? 'Dr. Meera Nair' : 'Aarav Sharma'}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.name && (
              <p id="register-name-error" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-slate-700"
            >
              College / Work Email <span className="text-rose-600">*</span>
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
              placeholder={role === 'admin' ? 'placement@college.edu' : 'aarav@college.edu'}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.email && (
              <p id="register-email-error" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password <span className="text-rose-600">*</span>
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
              placeholder="Minimum 6 characters"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.password && (
              <p id="register-password-error" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="block text-sm font-medium text-slate-700"
            >
              Confirm Password <span className="text-rose-600">*</span>
            </label>
            <input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined
              }
              placeholder="Re-enter password"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {fieldErrors.confirmPassword && (
              <p
                id="register-confirm-password-error"
                role="alert"
                className="mt-1 text-xs font-medium text-rose-600"
              >
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          {role === 'admin' && (
            <div>
              <label
                htmlFor="register-invite-code"
                className="block text-sm font-medium text-slate-700"
              >
                Admin Invite Code <span className="text-rose-600">*</span>
              </label>
              <input
                id="register-invite-code"
                type="password"
                value={adminInviteCode}
                onChange={(e) => setAdminInviteCode(e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.adminInviteCode)}
                aria-describedby={
                  fieldErrors.adminInviteCode ? 'register-invite-error' : undefined
                }
                placeholder="Enter server ADMIN_INVITE_CODE"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.adminInviteCode && (
                <p
                  id="register-invite-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-600"
                >
                  {fieldErrors.adminInviteCode}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Creating account...'
              : role === 'admin'
              ? 'Register as Admin'
              : 'Register as Student'}
          </button>
        </form>

        {role === 'student' && (
          <>
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Or continue with
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <GoogleAuthButton
              onClick={loginWithGoogle}
              disabled={submitting}
              label="Sign up with Google"
            />
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to={role === 'admin' ? '/login?role=admin' : '/login'}
            className="font-semibold text-indigo-600 hover:text-indigo-500"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
