import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Loader } from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';
import { getJobs } from '../services/jobService';
import { createOrder, verifyPayment } from '../services/paymentService';
import { getMyScans, uploadResumeScan } from '../services/scanService';

const MAX_PDF_BYTES = 5 * 1024 * 1024;

export const ResumeScannerPage = () => {
  const { user, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId') || '';

  const premiumScanCredits = user?.premiumScanCredits ?? 0;

  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState('');

  const [jobRoleId, setJobRoleId] = useState(initialRoleId);
  const [resumeFile, setResumeFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [usePremiumScan, setUsePremiumScan] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanning, setScanning] = useState(false);

  const [buyingCredit, setBuyingCredit] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [paymentError, setPaymentError] = useState('');

  const [latestScan, setLatestScan] = useState(null);

  const [historyState, setHistoryState] = useState({
    items: [],
    loading: true,
    error: '',
  });

  const loadJobRoles = useCallback(async () => {
    setRolesLoading(true);
    setRolesError('');
    try {
      const data = await getJobs({ page: 1, limit: 50, sortBy: 'newest' });
      const items = data.items || [];
      setRoles(items);
      if (items.length > 0) {
        setJobRoleId((current) => {
          if (current && items.some((role) => role.id === current)) {
            return current;
          }
          return items[0].id;
        });
      }
    } catch (err) {
      setRolesError(err.message || 'Unable to load active job roles.');
    } finally {
      setRolesLoading(false);
    }
  }, []);

  const loadScanHistory = useCallback(async () => {
    setHistoryState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const items = await getMyScans();
      setHistoryState({ items, loading: false, error: '' });
      if (items.length > 0) {
        setLatestScan((current) => current || items[0]);
      }
    } catch (err) {
      setHistoryState({
        items: [],
        loading: false,
        error: err.message || 'Unable to load scan history.',
      });
    }
  }, []);

  useEffect(() => {
    loadJobRoles();
    loadScanHistory();
  }, [loadJobRoles, loadScanHistory]);

  const handleFileChange = (event) => {
    setScanError('');
    const selected = event.target.files?.[0] || null;

    if (!selected) {
      setResumeFile(null);
      return;
    }

    if (selected.type !== 'application/pdf') {
      setScanError('Only PDF files (application/pdf) are accepted.');
      setResumeFile(null);
      event.target.value = '';
      return;
    }

    if (selected.size > MAX_PDF_BYTES) {
      setScanError('Resume PDF must be 5MB or smaller.');
      setResumeFile(null);
      event.target.value = '';
      return;
    }

    setResumeFile(selected);
  };

  const handleBuyPremiumScan = async () => {
    setPaymentError('');
    setPaymentMessage('');

    if (typeof window.Razorpay !== 'function') {
      setPaymentError(
        'Razorpay checkout script failed to load. Please refresh the page and try again.'
      );
      return;
    }

    setBuyingCredit(true);
    try {
      const orderData = await createOrder();

      const razorpay = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CampusHire AI',
        description: 'Premium Resume Deep Scan (1 Credit)',
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#4f46e5',
        },
        handler: async (checkoutResponse) => {
          try {
            const verification = await verifyPayment({
              razorpay_order_id: checkoutResponse.razorpay_order_id,
              razorpay_payment_id: checkoutResponse.razorpay_payment_id,
              razorpay_signature: checkoutResponse.razorpay_signature,
            });
            await refreshUser();
            setUsePremiumScan(true);
            setPaymentMessage(
              verification.message || '1 Premium Scan credit added to your account.'
            );
          } catch (verifyErr) {
            setPaymentError(
              verifyErr.message || 'Payment verification failed. Contact support.'
            );
          } finally {
            setBuyingCredit(false);
          }
        },
        modal: {
          ondismiss: () => {
            setBuyingCredit(false);
          },
        },
      });

      razorpay.on('payment.failed', (failureEvent) => {
        setPaymentError(
          failureEvent?.error?.description ||
            'Payment failed or was cancelled. Please try again.'
        );
        setBuyingCredit(false);
      });

      razorpay.open();
    } catch (err) {
      setPaymentError(err.message || 'Unable to initiate Razorpay order.');
      setBuyingCredit(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setScanError('');
    setPaymentMessage('');

    if (!jobRoleId) {
      setScanError('Please select a target job role.');
      return;
    }

    if (!resumeFile) {
      setScanError('Please attach a PDF resume (up to 5MB).');
      return;
    }

    const scanType =
      usePremiumScan && premiumScanCredits > 0 ? 'premium' : 'standard';

    setScanning(true);
    try {
      const created = await uploadResumeScan(resumeFile, jobRoleId, scanType);
      setLatestScan(created);
      setHistoryState((prev) => ({
        ...prev,
        items: [created, ...prev.items],
      }));
      setResumeFile(null);
      setFileInputKey((k) => k + 1);
      if (scanType === 'premium') {
        const updatedUser = await refreshUser();
        if ((updatedUser?.premiumScanCredits ?? 0) <= 0) {
          setUsePremiumScan(false);
        }
      }
    } catch (err) {
      setScanError(err.message || 'Failed to analyze resume.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            AI Resume-to-JD Heuristic Scanner
          </h1>
          <p className="text-sm text-slate-600">
            Upload your PDF resume to evaluate skill coverage against an active campus Job Role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            data-testid="premium-credits-badge"
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-800"
          >
            Premium Scan Credits: {premiumScanCredits}
          </span>

          <button
            type="button"
            onClick={handleBuyPremiumScan}
            disabled={buyingCredit || scanning}
            className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-xs hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {buyingCredit ? 'Opening Checkout...' : 'Buy Premium Scan (₹99)'}
          </button>

          <Link
            to="/jobs"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Job Roles
          </Link>
        </div>
      </div>

      {paymentMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {paymentMessage}
        </div>
      )}
      <ErrorBanner message={paymentError} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload Form */}
        <section
          aria-labelledby="scanner-form-heading"
          className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div>
            <h2 id="scanner-form-heading" className="text-lg font-bold text-slate-900">
              Upload Resume for Analysis
            </h2>
            <p className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              AI-generated heuristic assessment, not an official corporate ATS score.
            </p>
          </div>

          <ErrorBanner message={rolesError} onRetry={loadJobRoles} />
          <ErrorBanner message={scanError} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="jobRole"
                className="block text-sm font-medium text-slate-700"
              >
                Target Job Role <span className="text-rose-600">*</span>
              </label>
              <select
                id="jobRole"
                value={jobRoleId}
                onChange={(e) => setJobRoleId(e.target.value)}
                disabled={rolesLoading || scanning}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">
                  {rolesLoading ? 'Loading job roles...' : 'Select a job role...'}
                </option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.company} — {role.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="resumeFile"
                className="block text-sm font-medium text-slate-700"
              >
                PDF Resume (max 5MB) <span className="text-rose-600">*</span>
              </label>
              <input
                key={fileInputKey}
                id="resumeFile"
                type="file"
                accept="application/pdf"
                disabled={scanning}
                onChange={handleFileChange}
                className="mt-1.5 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700 cursor-pointer"
              />
              {resumeFile && (
                <p className="mt-1.5 text-xs font-medium text-emerald-700">
                  Ready: {resumeFile.name} ({Math.round(resumeFile.size / 1024)} KB)
                </p>
              )}
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={usePremiumScan && premiumScanCredits > 0}
                  disabled={premiumScanCredits <= 0 || scanning}
                  onChange={(e) => setUsePremiumScan(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-50"
                />
                <span className="text-xs leading-relaxed text-slate-700">
                  <span className="block font-semibold text-slate-900">
                    Run Premium Deep Scan (uses 1 credit)
                  </span>
                  {premiumScanCredits > 0
                    ? 'Includes ATS keyword breakdown and AI-rewritten STAR resume bullet points.'
                    : 'Purchase a ₹99 credit above to unlock ATS keyword breakdown and bullet rewrites.'}
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={scanning || rolesLoading || roles.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {scanning ? (
                <>
                  <Loader size="sm" label="" className="text-white" />
                  <span>Analyzing Resume...</span>
                </>
              ) : (
                <span>
                  {usePremiumScan && premiumScanCredits > 0
                    ? 'Run Premium Deep Scan'
                    : 'Scan Resume'}
                </span>
              )}
            </button>
          </form>
        </section>

        {/* Latest Result Card */}
        <section
          aria-labelledby="latest-result-heading"
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <h2 id="latest-result-heading" className="text-lg font-bold text-slate-900">
            Heuristic Skill-Gap Report
          </h2>

          {scanning ? (
            <div className="flex min-h-[220px] items-center justify-center">
              <Loader
                size="lg"
                label="Extracting PDF text and evaluating skills..."
              />
            </div>
          ) : !latestScan ? (
            <EmptyState
              title="No scan selected yet"
              subtitle="Upload a PDF resume against a campus Job Role to inspect your matched skills, gaps, and feedback."
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {latestScan.company} •{' '}
                    {new Date(latestScan.createdAt).toLocaleString()}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {latestScan.jobTitle}
                    </h3>
                    {latestScan.scanType === 'premium' && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
                        Premium Deep Scan
                      </span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-xl bg-indigo-50 px-3.5 py-2 text-xl font-extrabold text-indigo-700">
                  {latestScan.heuristicScore}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-valuenow={latestScan.heuristicScore}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Heuristic resume score"
                className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${latestScan.heuristicScore}%` }}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                    Matched Skills ({latestScan.matchedSkills.length})
                  </p>
                  {latestScan.matchedSkills.length === 0 ? (
                    <p className="text-xs text-slate-600">No direct matches detected.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {latestScan.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                    Missing Skills ({latestScan.missingSkills.length})
                  </p>
                  {latestScan.missingSkills.length === 0 ? (
                    <p className="text-xs text-emerald-700 font-medium">
                      All listed required skills matched!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {latestScan.missingSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Actionable Feedback
                </p>
                <p className="text-sm leading-relaxed text-slate-700">
                  {latestScan.feedback}
                </p>
              </div>

              {latestScan.scanType === 'premium' &&
                latestScan.atsKeywordBreakdown?.length > 0 && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-indigo-900">
                      ATS Keyword Breakdown
                    </p>
                    <div className="space-y-2">
                      {latestScan.atsKeywordBreakdown.map((item) => (
                        <div
                          key={item.keyword}
                          className="rounded-lg border border-indigo-100 bg-white px-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              {item.keyword}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold ${
                                item.found
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {item.found ? 'Detected' : 'Missing'}
                            </span>
                          </div>
                          {item.suggestion && (
                            <p className="mt-1 text-slate-600">{item.suggestion}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {latestScan.scanType === 'premium' &&
                latestScan.rewrittenBullets?.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                      Rewritten Resume Bullet Points
                    </p>
                    <div className="space-y-2.5">
                      {latestScan.rewrittenBullets.map((bullet, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-amber-100 bg-white p-3 text-xs space-y-1.5"
                        >
                          {bullet.original && (
                            <p className="text-slate-500">
                              <span className="font-semibold text-slate-600">
                                Original:{' '}
                              </span>
                              {bullet.original}
                            </p>
                          )}
                          <p className="text-slate-900 font-medium">
                            <span className="font-bold text-emerald-700">
                              Improved:{' '}
                            </span>
                            {bullet.improved}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </section>
      </div>

      {/* My Scan History */}
      <section
        aria-labelledby="scan-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="scan-history-heading" className="text-lg font-bold text-slate-900">
              My Scan History
            </h2>
            <p className="text-xs text-slate-500">
              Click any previous scan to review its skill breakdown and feedback.
            </p>
          </div>
        </div>

        <ErrorBanner message={historyState.error} onRetry={loadScanHistory} />

        {historyState.loading ? (
          <Loader variant="skeleton" rows={3} label="Loading your scan history..." />
        ) : historyState.items.length === 0 ? (
          <EmptyState
            title="No resume scans yet"
            subtitle="Your completed resume-to-JD heuristic scans will appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {historyState.items.map((scan) => {
              const isSelected = latestScan?.id === scan.id;
              return (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => setLatestScan(scan)}
                  className={`flex w-full flex-col gap-2 py-3.5 px-3 text-left sm:flex-row sm:items-center sm:justify-between rounded-xl transition-colors cursor-pointer ${
                    isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <span>
                        {scan.company} — {scan.jobTitle}
                      </span>
                      {scan.scanType === 'premium' && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                          Premium
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(scan.createdAt).toLocaleString()} • Matched{' '}
                      {scan.matchedSkills.length} • Missing {scan.missingSkills.length}
                    </p>
                  </div>

                  <span className="shrink-0 self-start sm:self-center rounded-xl bg-indigo-50 px-3 py-1.5 text-sm font-bold text-indigo-700">
                    {scan.heuristicScore}%
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
