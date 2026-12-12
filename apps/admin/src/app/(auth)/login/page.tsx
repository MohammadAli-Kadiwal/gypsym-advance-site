'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { authService } from '@/services/auth.service';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Mail,
} from 'lucide-react';
import { settingsService } from '@/services/settings.service';
import { isValidImageUrl } from '@/lib/branding-context';

type AuthViewMode = 'login' | 'verify-2fa' | 'forgot-email' | 'forgot-reset';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, verifyLogin2fa } = useAuth();

  const [mode, setMode] = React.useState<AuthViewMode>('login');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);

  // 2FA & Forgot Password OTP State
  const [challengeToken, setChallengeToken] = React.useState('');
  const [emailMasked, setEmailMasked] = React.useState('');
  const [otp, setOtp] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showNewPassword, setShowNewPassword] = React.useState(false);
  const [resendCooldown, setResendCooldown] = React.useState(0);

  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [logoUrl, setLogoUrl] = React.useState<string | null>(null);
  const [companyName, setCompanyName] = React.useState('Gypsym');
  const [logoError, setLogoError] = React.useState(false);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  React.useEffect(() => {
    settingsService.getBranding()
      .then((res: any) => {
        const resolvedLogo =
          (isValidImageUrl(res?.logoLight) && res.logoLight) ||
          (isValidImageUrl(res?.favicon) && res.favicon) ||
          (isValidImageUrl(res?.logoDark) && res.logoDark) ||
          null;
        if (resolvedLogo) setLogoUrl(resolvedLogo);
        if (res?.companyName) setCompanyName(res.companyName);
      })
      .catch(() => {});
  }, []);

  const redirectPath = searchParams?.get('redirect') || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    const res = await login(email, password);

    if (!res.success) {
      setErrorMessage(res.error || 'Invalid credentials. Please verify your email and password.');
      setLoading(false);
    } else if (res.requiresTwoFactor && res.challengeToken) {
      setChallengeToken(res.challengeToken);
      setEmailMasked(res.emailMasked || email);
      setOtp('');
      setResendCooldown(30);
      setInfoMessage(`A 6-digit verification code has been sent to ${res.emailMasked || email}.`);
      setMode('verify-2fa');
      setLoading(false);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push(redirectPath);
      }, 500);
    }
  };

  const handleVerify2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);

    const res = await verifyLogin2fa(challengeToken, otp);
    if (!res.success) {
      setErrorMessage(res.error || 'Invalid or expired 6-digit OTP code.');
      setLoading(false);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push(redirectPath);
      }, 400);
    }
  };

  const handleResend2fa = async () => {
    if (resendCooldown > 0 || !challengeToken) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await authService.resendLogin2fa(challengeToken);
      if (res.challengeToken) setChallengeToken(res.challengeToken);
      setResendCooldown(30);
      setInfoMessage(`A fresh 6-digit code was sent to ${res.emailMasked || emailMasked}.`);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const res = await authService.forgotPassword(email);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setResendCooldown(30);
      setInfoMessage(res.message || 'If an account matches that email, a 6-digit OTP has been sent.');
      setMode('forgot-reset');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to send password reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword({ email, otp, newPassword });
      setPassword('');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setMode('login');
      setInfoMessage(res.message || 'Password updated successfully. You can now sign in.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden">
      <style>{`
        @keyframes floatOrb {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-28px) scale(1.06); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .anim-0 { animation: fadeUp 0.45s 0.0s ease both; }
        .anim-1 { animation: fadeUp 0.45s 0.1s ease both; }
        .anim-2 { animation: fadeUp 0.45s 0.2s ease both; }
        .anim-3 { animation: fadeUp 0.45s 0.3s ease both; }
        .orb-1  { animation: floatOrb 9s ease-in-out infinite; }
        .orb-2  { animation: floatOrb 12s ease-in-out infinite reverse; }
        .input-field {
          width: 100%;
          height: 44px;
          padding: 0 16px;
          border-radius: 12px;
          border: 1.5px solid #e2e8f0;
          background: #f8fafc;
          font-size: 14px;
          color: #0f172a;
          outline: none;
          transition: border-color 0.15s, background 0.15s;
        }
        .input-field::placeholder { color: #94a3b8; }
        .input-field:focus { border-color: #0f172a; background: #fff; }
        .input-field-pr { padding-right: 44px; }
      `}</style>

      {/* ──────────────────── LEFT PANEL ──────────────────── */}
      <div
        className="hidden lg:flex lg:w-[52%] xl:w-[55%] relative flex-col justify-between p-10 overflow-hidden"
        style={{
          backgroundImage: `url(${process.env.NEXT_PUBLIC_BASE_PATH || ''}/login-panel-bg.jpg)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/65 via-slate-900/45 to-transparent" />

        {/* Floating ambient orbs */}
        <div className="orb-1 absolute top-[30%] left-[20%] w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)' }} />
        <div className="orb-2 absolute bottom-[20%] right-[15%] w-64 h-64 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.14) 0%, transparent 70%)' }} />

        {/* Top: Brand mark */}
        <div className="relative z-10">
          {logoUrl && !logoError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={companyName}
              className="h-9 max-w-[150px] object-contain brightness-0 invert"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white font-bold text-base">
                G
              </div>
              <span className="text-white font-bold text-base tracking-tight">{companyName}</span>
            </div>
          )}
        </div>

        {/* Center: Hero copy */}
        <div className="relative z-10 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse block" />
            <span className="text-[11px] font-medium text-white/80 uppercase tracking-wider">Admin Portal</span>
          </div>
          <h2 className="text-5xl xl:text-6xl font-black text-white leading-[1.05] tracking-tight">
            Welcome<br />back.
          </h2>
          <p className="text-sm text-white/55 max-w-xs leading-relaxed">
            Sign in to manage content, SEO, users and settings across your Shopify platform.
          </p>
        </div>

        {/* Bottom: Feature pills */}
        <div className="relative z-10 flex flex-wrap gap-2">
          {['Content Management', 'SEO Studio', 'User Roles', 'E-Commerce Tools'].map((label) => (
            <span
              key={label}
              className="px-3 py-1.5 rounded-full border border-white/12 text-[11px] font-medium text-white/65"
              style={{ background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(8px)' }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* ──────────────────── RIGHT PANEL ──────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white px-6 py-14">

        {/* Mobile-only logo */}
        <div className="lg:hidden mb-8 flex flex-col items-center">
          {logoUrl && !logoError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={companyName}
              className="h-10 max-w-[150px] object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white font-bold text-xl">
              G
            </div>
          )}
        </div>

        <div className="w-full max-w-[370px] space-y-7">

          {/* Heading */}
          <div className="space-y-1 anim-0">
            <h1 className="text-[28px] font-black text-slate-900 tracking-tight leading-tight">
              {mode === 'login' && 'Sign in'}
              {mode === 'verify-2fa' && 'Two-Factor Verification'}
              {mode === 'forgot-email' && 'Reset Password'}
              {mode === 'forgot-reset' && 'Enter OTP & New Password'}
            </h1>
            <p className="text-sm text-slate-400">
              {mode === 'login' && 'Enter your credentials to continue.'}
              {mode === 'verify-2fa' && `Enter the 6-digit OTP sent to ${emailMasked || 'your email'}.`}
              {mode === 'forgot-email' && 'Enter your admin email to receive a 6-digit OTP.'}
              {mode === 'forgot-reset' && 'Verify the email OTP and choose a new password.'}
            </p>
          </div>

          {/* Error / Info / Success */}
          {errorMessage && (
            <div className="anim-0 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}
          {infoMessage && !errorMessage && !success && (
            <div className="anim-0 p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-xs text-sky-800">
              <Mail className="h-4 w-4 shrink-0 mt-0.5 text-sky-600" />
              <span>{infoMessage}</span>
            </div>
          )}
          {success && (
            <div className="anim-0 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Authenticated. Redirecting...</span>
            </div>
          )}

          {/* Mode 1: Sign In */}
          {mode === 'login' && (
            <form onSubmit={handleSubmit} className="space-y-5 anim-1">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-700 block">Email address</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gypsym.com"
                  className="input-field"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setInfoMessage(null);
                      setMode('forgot-email');
                    }}
                    className="text-[12px] text-slate-500 hover:text-slate-900 transition-colors font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    placeholder="••••••••••"
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field input-field-pr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || success}
                style={{
                  width: '100%',
                  height: '44px',
                  borderRadius: '12px',
                  background: loading || success ? '#94a3b8' : '#0f172a',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: 600,
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: loading || success ? 'not-allowed' : 'pointer',
                  transition: 'background 0.15s, transform 0.1s',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Mode 2: 2FA Email OTP Verification */}
          {mode === 'verify-2fa' && (
            <form onSubmit={handleVerify2fa} className="space-y-5 anim-1">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-700 block">
                  6-Digit Verification Code (OTP)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="input-field text-center font-mono text-lg tracking-[0.4em] font-bold"
                />
              </div>

              <button
                type="submit"
                disabled={loading || success || otp.length !== 6}
                style={{
                  width: '100%',
                  height: '44px',
                  borderRadius: '12px',
                  background: loading || success || otp.length !== 6 ? '#94a3b8' : '#0f172a',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: 600,
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: loading || success || otp.length !== 6 ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verifying OTP...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Verify &amp; Sign in
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setInfoMessage(null);
                    setOtp('');
                    setMode('login');
                  }}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign in
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleResend2fa}
                  className="text-slate-700 hover:text-slate-950 font-semibold disabled:text-slate-400"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* Mode 3: Forgot Password — Request Email OTP */}
          {mode === 'forgot-email' && (
            <form onSubmit={handleSendResetOtp} className="space-y-5 anim-1">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-700 block">
                  Registered Admin Email
                </label>
                <input
                  type="email"
                  required
                  autoFocus
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gypsym.com"
                  className="input-field"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  height: '44px',
                  borderRadius: '12px',
                  background: loading ? '#94a3b8' : '#0f172a',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: 600,
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send OTP Code
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setInfoMessage(null);
                  setMode('login');
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 font-medium"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign in
              </button>
            </form>
          )}

          {/* Mode 4: Forgot Password — Verify OTP & Set New Password */}
          {mode === 'forgot-reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4 anim-1">
              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-700 block">
                  6-Digit Email OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="input-field text-center font-mono text-lg tracking-[0.4em] font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-700 block">
                  New Password (min 8 chars)
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="input-field input-field-pr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                    tabIndex={-1}
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] font-semibold text-slate-700 block">
                  Confirm New Password
                </label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="input-field"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                style={{
                  width: '100%',
                  height: '44px',
                  borderRadius: '12px',
                  background: loading || otp.length !== 6 ? '#94a3b8' : '#0f172a',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: 600,
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: loading || otp.length !== 6 ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Resetting Password...
                  </>
                ) : (
                  <>
                    Reset Password
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setInfoMessage(null);
                    setMode('login');
                  }}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign in
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={handleSendResetOtp}
                  className="text-slate-700 hover:text-slate-950 font-semibold disabled:text-slate-400"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* Footer */}
          <p className="text-center text-[11px] text-slate-300 anim-3">
            Restricted to authorised personnel only.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-slate-900" />}>
      <LoginForm />
    </React.Suspense>
  );
}

