import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Lock,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { DERIV_APP_ID, derivApi, getDerivOAuthUrl } from '../services/derivApi';
import {
  AuthModalMode,
  DerivAccount,
  DerivConnectionStatus,
  DerivOAuthSession,
} from '../types/trading';

interface AuthModalProps {
  mode: AuthModalMode;
  onClose: () => void;
  wsStatus: DerivConnectionStatus;
  account: DerivAccount | null;
  oauthAccounts?: DerivOAuthSession[];
  onSwitchAccount?: (session: DerivOAuthSession) => Promise<void>;
  onAuthorizeToken: (token: string) => Promise<void>;
  onDisconnectAccount: () => Promise<void>;
  onLogEvent: (message: string, level?: 'info' | 'warning' | 'action') => void;
}

export function AuthModal({
  mode,
  onClose,
  wsStatus,
  account,
  oauthAccounts = [],
  onSwitchAccount,
  onAuthorizeToken,
  onDisconnectAccount,
  onLogEvent,
}: AuthModalProps) {
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!mode) return null;

  const isConnect = mode === 'connect';
  const isLogin = mode === 'login';

  const statusText =
    wsStatus === 'connected'
      ? 'Connected'
      : wsStatus === 'connecting'
        ? 'Connecting...'
        : wsStatus === 'error'
          ? 'Connection error'
          : 'Disconnected';

  const statusDot =
    wsStatus === 'connected'
      ? 'bg-[#12c471]'
      : wsStatus === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : wsStatus === 'error'
          ? 'bg-rose-500'
          : 'bg-slate-500';

  const handleTokenSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!token.trim()) {
      setError('Please paste a Deriv Demo or Real API token.');
      return;
    }

    setSubmitting(true);
    try {
      await onAuthorizeToken(token.trim());
      setToken('');
      setFeedback('Account authorized via Deriv WebSocket.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to authorize Deriv API token.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisconnect = async () => {
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await onDisconnectAccount();
      setFeedback('Deriv account disconnected from this session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAuthPreviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(
      `${isLogin ? 'Log in' : 'Sign up'} is not connected to a backend account database. Use Connect Deriv for live WebSocket authorization.`
    );
    onLogEvent(
      `${isLogin ? 'Log in' : 'Sign up'} form submitted — use Connect Deriv to authorize.`,
      'info'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#101827] border border-[#24334a] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 flex items-center justify-between border-b border-[#1c283d]">
          <div className="flex items-center gap-2.5">
            {isConnect ? (
              <div className="w-8 h-8 rounded-lg bg-[#0f253b] border border-[#204c75] flex items-center justify-center text-[#38bdf8]">
                <Link2 className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#241610] border border-[#52301a] flex items-center justify-center text-[#ff6b1a]">
                <Lock className="w-4 h-4" />
              </div>
            )}
            <div>
              <h2 id="auth-modal-title" className="text-[15px] font-bold text-slate-100">
                {isConnect
                  ? 'Connect Deriv Account'
                  : isLogin
                    ? 'Log in to trade with ASAPH'
                    : 'Create an account'}
              </h2>
              <div className="flex items-center gap-1.5 text-[11.5px] text-slate-400">
                <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                <span>{statusText}</span>
                <span>·</span>
                <span className="font-mono text-[11px] text-slate-500 truncate max-w-[140px]">
                  {DERIV_APP_ID}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isConnect && (wsStatus === 'error' || wsStatus === 'disconnected') && (
              <button
                type="button"
                onClick={() => {
                  void derivApi.reconnect().catch(() => {
                    // Status listener updates UI
                  });
                }}
                className="h-7 px-2.5 rounded-md text-[11px] font-semibold bg-[#16273d] border border-[#2a4a70] text-[#5db8f5] hover:bg-[#1c3350] cursor-pointer whitespace-nowrap"
              >
                Reconnect
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-[#192438] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {isConnect ? (
          <div className="p-5 space-y-4">
            {account ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#0b1220] border border-[#1f3b2e] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#34d399]">
                      <CheckCircle2 className="w-4 h-4" />
                      Authorized
                    </span>
                    <span
                      className={`text-[10.5px] font-mono font-bold px-2 py-0.5 rounded ${
                        account.isVirtual
                          ? 'bg-sky-500/20 text-[#38bdf8] border border-sky-500/35'
                          : 'bg-emerald-500/20 text-[#34d399] border border-emerald-500/35'
                      }`}
                    >
                      {account.isVirtual ? 'DEMO' : 'REAL'}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12px] text-slate-400">Balance</span>
                    <span className="font-mono text-[20px] font-bold text-slate-50 tabular-nums">
                      {account.balance.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      {account.currency}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#1c283d]">
                    <span className="text-slate-400">Login ID</span>
                    <span className="font-mono text-slate-200">{account.loginId}</span>
                  </div>
                </div>

                {oauthAccounts.length > 1 && onSwitchAccount && (
                  <div className="space-y-1.5">
                    <span className="block text-[11.5px] font-medium text-slate-400">
                      Switch authorized Deriv account
                    </span>
                    <div className="grid grid-cols-1 gap-2">
                      {oauthAccounts.map((item) => {
                        const isCurrent = item.loginId === account.loginId;
                        return (
                          <button
                            key={item.loginId}
                            type="button"
                            disabled={submitting || isCurrent}
                            onClick={async () => {
                              setSubmitting(true);
                              setError(null);
                              try {
                                await onSwitchAccount(item);
                                setFeedback(`Switched to ${item.loginId} (${item.isVirtual ? 'DEMO' : 'REAL'}).`);
                              } catch (err) {
                                setError(err instanceof Error ? err.message : 'Failed to switch account.');
                              } finally {
                                setSubmitting(false);
                              }
                            }}
                            className={`w-full px-3 py-2 rounded-lg border flex items-center justify-between text-[12px] font-mono transition-colors cursor-pointer disabled:cursor-default ${
                              isCurrent
                                ? 'bg-[#132638] border-[#38bdf8]/70 text-slate-100'
                                : 'bg-[#0b1220] border-[#1f2c42] text-slate-300 hover:border-[#304566]'
                            }`}
                          >
                            <span>{item.loginId}</span>
                            <span className="inline-flex items-center gap-2">
                              <span className="text-slate-400">{item.currency}</span>
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  item.isVirtual
                                    ? 'bg-sky-500/20 text-[#38bdf8]'
                                    : 'bg-emerald-500/20 text-[#34d399]'
                                }`}
                              >
                                {item.isVirtual ? 'DEMO' : 'REAL'}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {error && (
                  <p className="text-[12px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                {feedback && (
                  <p className="text-[12px] text-[#34d399] bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
                    {feedback}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[12.5px] font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 cursor-pointer disabled:opacity-60"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Disconnect</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9 px-4 rounded-lg text-[12.5px] font-bold bg-[#ff6b1a] hover:bg-[#ff7f38] text-[#0b0f17] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-lg bg-[#0b1220] border border-[#1d2a40] p-3 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#38bdf8] shrink-0 mt-0.5" />
                  <p className="text-[12px] leading-relaxed text-slate-300">
                    Your Deriv API token stays only in this browser session&apos;s memory /
                    sessionStorage and is never hardcoded or sent to any third-party server.
                  </p>
                </div>

                {/* Option A: Paste Demo API Token */}
                <form onSubmit={handleTokenSubmit} className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="deriv-token-input"
                      className="block text-[12px] font-medium text-slate-200"
                    >
                      Option 1 · Paste Demo API token
                    </label>
                    <div className="relative">
                      <input
                        id="deriv-token-input"
                        type={showToken ? 'text' : 'password'}
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Paste your Deriv API token"
                        className="w-full h-10 pl-3 pr-10 rounded-lg bg-[#0a101d] border border-[#233149] font-mono text-[12.5px] text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:outline-none focus:border-[#38bdf8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken((prev) => !prev)}
                        aria-label={showToken ? 'Hide token' : 'Show token'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        {showToken ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="text-[12px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}

                  {feedback && (
                    <p className="text-[12px] text-[#34d399] bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
                      {feedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 rounded-lg text-[13px] font-bold bg-[#38bdf8] hover:bg-[#56cbff] text-[#071929] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Authorizing...' : 'Authorize token'}
                  </button>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <div className="h-px flex-1 bg-[#1e2a3f]" />
                  <span>OR</span>
                  <div className="h-px flex-1 bg-[#1e2a3f]" />
                </div>

                {/* Option B: Deriv OAuth Link */}
                <div className="space-y-2">
                  <span className="block text-[12px] font-medium text-slate-200">
                    Option 2 · Deriv OAuth
                  </span>
                  <a
                    href={getDerivOAuthUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onLogEvent('Opened Deriv OAuth sign-in page in a new tab.', 'action')
                    }
                    className="w-full h-10 rounded-lg bg-[#ff6b1a] hover:bg-[#ff7f38] text-[#0b0f17] text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Sign in with Deriv OAuth</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </>
            )}
          </div>
        ) : (
          <form onSubmit={handleAuthPreviewSubmit} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-slate-300">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 rounded-lg bg-[#0a101d] border border-[#233149] text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-slate-300">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-lg bg-[#0a101d] border border-[#233149] text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>

            {feedback && (
              <p className="text-[12px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                {feedback}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg text-[12.5px] font-medium text-slate-200 bg-[#152033] border border-[#263650] hover:bg-[#1c2a42] cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg text-[12.5px] font-bold bg-[#ff6b1a] hover:bg-[#ff7f38] text-[#0b0f17] cursor-pointer"
              >
                {isLogin ? 'Log in' : 'Sign up'}
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
              <div className="h-px flex-1 bg-[#1e2a3f]" />
              <span>OR DERIV ACCOUNT</span>
              <div className="h-px flex-1 bg-[#1e2a3f]" />
            </div>

            <a
              href={getDerivOAuthUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                onLogEvent('Opened Deriv OAuth sign-in page in a new tab.', 'action')
              }
              className="w-full h-10 rounded-lg bg-[#0f253b] hover:bg-[#153452] border border-[#204c75] text-[#5db8f5] text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Continue with Deriv OAuth</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </form>
        )}
      </div>
    </div>
  );
}
