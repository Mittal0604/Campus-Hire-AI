import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { Loader } from '../components/ui/Loader';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../services/interviewService';
import { getJobs } from '../services/jobService';

const TOTAL_QUESTIONS = 5;

export const MockInterviewPage = () => {
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId') || '';

  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesError, setRolesError] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState(initialRoleId);

  const [activeSession, setActiveSession] = useState(null);
  const [startingSession, setStartingSession] = useState(false);
  const [sessionError, setSessionError] = useState('');

  const [answer, setAnswer] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [loadingSessionDetail, setLoadingSessionDetail] = useState(false);

  const [historyState, setHistoryState] = useState({
    items: [],
    loading: true,
    error: '',
  });

  const loadRoles = useCallback(async () => {
    setRolesLoading(true);
    setRolesError('');
    try {
      const data = await getJobs({ page: 1, limit: 50, sortBy: 'newest' });
      const items = data.items || [];
      setRoles(items);
      if (items.length > 0) {
        setSelectedRoleId((current) => {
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

  const loadPastSessions = useCallback(async () => {
    setHistoryState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const items = await getMyInterviews();
      setHistoryState({ items, loading: false, error: '' });
    } catch (err) {
      setHistoryState({
        items: [],
        loading: false,
        error: err.message || 'Unable to load past interview sessions.',
      });
    }
  }, []);

  useEffect(() => {
    loadRoles();
    loadPastSessions();
  }, [loadRoles, loadPastSessions]);

  const handleStartInterview = async (event) => {
    event.preventDefault();
    setSessionError('');

    if (!selectedRoleId) {
      setSessionError('Please select a target job role to begin.');
      return;
    }

    setStartingSession(true);
    try {
      const created = await startInterview(selectedRoleId);
      setActiveSession(created);
      setAnswer('');
      setHistoryState((prev) => ({
        ...prev,
        items: [created, ...prev.items],
      }));
    } catch (err) {
      setSessionError(err.message || 'Could not start mock interview.');
    } finally {
      setStartingSession(false);
    }
  };

  const handleSubmitAnswer = async (event) => {
    event.preventDefault();
    if (!activeSession) return;
    setSessionError('');

    const trimmed = answer.trim();
    if (trimmed.length < 5) {
      setSessionError('Please enter at least 5 characters for your response.');
      return;
    }

    setSubmittingAnswer(true);
    try {
      const updated = await submitAnswer(activeSession.id, trimmed);
      setActiveSession(updated);
      setAnswer('');
      setHistoryState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === updated.id ? updated : item
        ),
      }));
    } catch (err) {
      setSessionError(err.message || 'Failed to submit interview answer.');
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleSelectPastSession = async (sessionId) => {
    setSessionError('');
    setLoadingSessionDetail(true);
    try {
      const fetched = await getInterviewById(sessionId);
      setActiveSession(fetched);
      setAnswer('');
    } catch (err) {
      setSessionError(err.message || 'Unable to load interview session.');
    } finally {
      setLoadingSessionDetail(false);
    }
  };

  const handleStartNew = () => {
    setActiveSession(null);
    setAnswer('');
    setSessionError('');
  };

  const isCompleted = activeSession?.status === 'completed';
  const turns = activeSession?.turns || [];
  const completedTurns = isCompleted ? turns : turns.slice(0, -1);
  const currentTurn = !isCompleted && turns.length > 0 ? turns[turns.length - 1] : null;
  const currentQuestionNum = turns.length;

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Role-Based AI Mock Interview
          </h1>
          <p className="text-sm text-slate-600">
            Complete a 5-turn technical &amp; behavioral interview tailored to your target campus role.
          </p>
        </div>

        <Link
          to="/jobs"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse Job Roles
        </Link>
      </div>

      <ErrorBanner message={rolesError} onRetry={loadRoles} />
      <ErrorBanner message={sessionError} />

      {loadingSessionDetail && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 flex justify-center">
          <Loader size="lg" label="Loading interview session..." />
        </div>
      )}

      {/* 1. Start View */}
      {!activeSession && !loadingSessionDetail && (
        <section
          aria-labelledby="start-interview-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
        >
          <div>
            <h2 id="start-interview-heading" className="text-lg font-bold text-slate-900">
              Start a New Mock Interview
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose an active campus Job Role. You will answer 5 progressive questions with real-time scoring and feedback.
            </p>
          </div>

          <form onSubmit={handleStartInterview} className="space-y-4">
            <div>
              <label
                htmlFor="jobRole"
                className="block text-sm font-medium text-slate-700"
              >
                Target Job Role <span className="text-rose-600">*</span>
              </label>
              <select
                id="jobRole"
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                disabled={rolesLoading || startingSession}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">
                  {rolesLoading ? 'Loading active roles...' : 'Select a job role...'}
                </option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.company} — {role.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={startingSession || rolesLoading || roles.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {startingSession ? (
                <>
                  <Loader size="sm" label="" className="text-white" />
                  <span>Generating Question 1...</span>
                </>
              ) : (
                <span>Start Mock Interview</span>
              )}
            </button>
          </form>
        </section>
      )}

      {/* 2. Active Session View */}
      {activeSession && !isCompleted && !loadingSessionDetail && (
        <section
          aria-label="Active mock interview session"
          className="space-y-5"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  {activeSession.company}
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {activeSession.jobTitle}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                  Question {currentQuestionNum} of {TOTAL_QUESTIONS}
                </span>
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{
                  width: `${Math.round((completedTurns.length / TOTAL_QUESTIONS) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Previous Completed Turns */}
          {completedTurns.length > 0 && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Previous Questions &amp; Feedback
              </h3>
              {completedTurns.map((turn, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Q{idx + 1}: {turn.question}
                  </p>
                  <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 whitespace-pre-wrap">
                    {turn.answer}
                  </p>
                  <div className="flex flex-col gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                    <div className="flex items-center justify-between">
                      <span className="font-bold uppercase tracking-wide text-emerald-800">
                        AI Feedback
                      </span>
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-bold text-white">
                        {turn.score} / 10
                      </span>
                    </div>
                    <p>{turn.feedback}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Current Question Card */}
          {currentTurn && (
            <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs space-y-4">
              <div className="rounded-xl bg-indigo-50/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-700 mb-1">
                  Question {currentQuestionNum} of {TOTAL_QUESTIONS}
                </p>
                <p className="text-base font-medium leading-relaxed text-slate-900">
                  {currentTurn.question}
                </p>
              </div>

              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <div>
                  <label
                    htmlFor="answer"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Your Answer <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="answer"
                    rows={5}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    disabled={submittingAnswer}
                    placeholder="Structure your answer clearly: explain the approach, trade-offs, and how you handle edge cases..."
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    {answer.trim().length} / 3000 characters (minimum 5)
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="submit"
                    disabled={submittingAnswer}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submittingAnswer ? (
                      <>
                        <Loader size="sm" label="" className="text-white" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <span>
                        {currentQuestionNum === TOTAL_QUESTIONS
                          ? 'Submit Final Answer'
                          : 'Submit Answer'}
                      </span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      )}

      {/* 3. Completed Summary View */}
      {activeSession && isCompleted && !loadingSessionDetail && (
        <section
          aria-label="Completed interview summary"
          className="space-y-6"
        >
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3">
            <span className="inline-flex rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Interview Completed
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Overall Score: {activeSession.overallScore} / 100
            </h2>
            <p className="text-sm text-slate-700">
              <strong>{activeSession.company}</strong> — {activeSession.jobTitle}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleStartNew}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Start New Interview
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <h3 className="text-lg font-bold text-slate-900">
              Turn-by-Turn Q&amp;A Breakdown
            </h3>
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className="space-y-2.5 border-b border-slate-100 pb-5 last:border-b-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-bold text-slate-900">
                    Q{idx + 1}. {turn.question}
                  </p>
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                    {turn.score ?? 0} / 10
                  </span>
                </div>
                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700 whitespace-pre-wrap">
                  {turn.answer || 'No answer recorded.'}
                </p>
                <p className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs leading-relaxed text-emerald-950">
                  <strong>Feedback:</strong> {turn.feedback}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Past Sessions List */}
      <section
        aria-labelledby="past-sessions-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
      >
        <div>
          <h2 id="past-sessions-heading" className="text-lg font-bold text-slate-900">
            Past Interview Sessions
          </h2>
          <p className="text-xs text-slate-500">
            Click a session to inspect completed Q&amp;A feedback or resume an in-progress interview.
          </p>
        </div>

        <ErrorBanner message={historyState.error} onRetry={loadPastSessions} />

        {historyState.loading ? (
          <Loader variant="skeleton" rows={3} label="Loading past interview sessions..." />
        ) : historyState.items.length === 0 ? (
          <EmptyState
            title="No mock interviews yet"
            subtitle="Start a role-based mock interview above to build your practice history."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {historyState.items.map((item) => {
              const selected = activeSession?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPastSession(item.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-xl px-3 py-3 text-left transition-colors cursor-pointer ${
                    selected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.company} — {item.jobTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(item.createdAt).toLocaleString()} • {item.turns.length}/
                      {TOTAL_QUESTIONS} turns
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                    {item.status === 'completed' && (
                      <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                        {item.overallScore}%
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
