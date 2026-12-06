import React, { useState } from 'react';
import { useNavigate, Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { AuthApiError } from '../../api/auth';
import { StartupApiError } from '../../api/startups';
import { useApp } from '../../context/AppContext';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('inviteToken');
  const { loginWithBackend, acceptWorkspaceInvite, currentUser, isAuthenticated } = useApp();

  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!emailPattern.test(trimmedEmail) || !password) {
      setError('Please provide a valid email and password.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const user = await loginWithBackend({
        email: trimmedEmail,
        password,
        isPlatformAdmin,
        rememberMe,
        skipStartupWorkspaceProvisioning: Boolean(inviteToken),
      });
      const workspaceType = inviteToken
        ? await acceptWorkspaceInvite(inviteToken, user.id)
        : user.workspaceType;
      navigate(
        isPlatformAdmin
          ? '/admin/tenants'
          : workspaceType === 'INSTITUTION'
            ? '/institution/dashboard'
            : workspaceType === 'STARTUP'
              ? '/startup/dashboard'
              : '/auth/register'
      );
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthenticated && !inviteToken && currentUser.workspaceType) {
    return (
      <Navigate
        to={currentUser.role === 'PLATFORM_ADMIN'
          ? '/admin/tenants'
          : currentUser.workspaceType === 'INSTITUTION'
            ? '/institution/dashboard'
            : '/startup/dashboard'}
        replace
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F5F0]">
      {/* Left Column: Deep Navy Brand Panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-[#16213A] text-white p-12 flex-col justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-6 h-6 rounded bg-white text-[#16213A] flex items-center justify-center font-bold text-xs">
            G
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">
            Grant Ledger
          </span>
        </div>

        <div className="max-w-md my-auto">
          <h1 className="text-3xl font-serif font-normal leading-tight text-white mb-4">
            One sign-in for every workspace you belong to
          </h1>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            Founders, finance leads, reviewers and committee members each see only what their role allows.
          </p>
        </div>

        <div className="text-[11px] text-[#94A3B8]">
          Secured with JWT session authentication.
        </div>
      </div>

      {/* Right Column: Sign In Form */}
      <div className="w-full lg:w-7/12 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
              Sign in
            </h2>
          </div>

          {/* Account Type Selector matching backend /api/auth/login vs /api/platform/auth/login */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAE6DE] rounded-lg border border-[#DDD8CC]">
            <button
              type="button"
              onClick={() => {
                setIsPlatformAdmin(false);
                setError(null);
              }}
              className={`py-2 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                !isPlatformAdmin
                  ? 'bg-white text-[#16213A] shadow-sm'
                  : 'text-[#5A6275] hover:text-[#16213A]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Workspace User
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlatformAdmin(true);
                setError(null);
              }}
              className={`py-2 px-3 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition ${
                isPlatformAdmin
                  ? 'bg-white text-[#16213A] shadow-sm'
                  : 'text-[#5A6275] hover:text-[#16213A]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Platform Admin
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-[#FBE6E4] border border-[#F7C6C2] text-xs text-[#9B1C1C] flex items-start gap-2.5">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#9B1C1C]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#16213A] font-medium mb-1">
                Email address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.com"
                className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[#16213A] font-medium">
                  Password
                </label>
                <Link to="/auth/forgot" className="text-[#0E6466] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2 pr-10 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#5A6275] hover:text-[#0E6466]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-[#DDD8CC] text-[#0E6466] focus:ring-[#0E6466]"
              />
              <label htmlFor="remember" className="text-[#5A6275] cursor-pointer">
                Keep me signed in on this device
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-[#0E6466] hover:bg-[#0A4F51] disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-xs rounded-md shadow-sm transition"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <Link
            to={inviteToken
              ? `/auth/register?inviteToken=${encodeURIComponent(inviteToken)}&email=${encodeURIComponent(email.trim())}`
              : '/auth/register'}
            className="w-full py-2.5 px-4 bg-white border border-[#DDD8CC] hover:border-[#0E6466] text-[#0E6466] font-medium text-xs rounded-md shadow-sm transition flex items-center justify-center gap-2"
          >
            {inviteToken ? 'Create account with invitation' : 'Create an account'} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { registerWithBackend, acceptWorkspaceInvite, currentUser, isAuthenticated } = useApp();
  const inviteToken = searchParams.get('inviteToken');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordScore = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const passwordLabels = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
  const passwordColors = ['bg-[#DDD8CC]', 'bg-[#9B1C1C]', 'bg-[#7A4A00]', 'bg-[#0E6466]', 'bg-[#1D5E3A]'];

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const passwordByteLength = new TextEncoder().encode(password).length;

    if (!trimmedName) {
      setError('Enter your full name.');
      return;
    }
    if (!emailPattern.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (passwordByteLength > 72) {
      setError('Password must be 72 bytes or fewer.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptTerms) {
      setError('Accept the workspace terms to finish registration.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const user = await registerWithBackend({
        name: trimmedName,
        email: trimmedEmail,
        password,
        inviteToken,
      });
      const workspaceType = inviteToken
        ? await acceptWorkspaceInvite(inviteToken, user.id)
        : user.workspaceType;
      if (!workspaceType) {
        throw new Error('Your account was created, but workspace setup did not complete. Sign in to try again.');
      }
      navigate(
        workspaceType === 'INSTITUTION'
          ? '/institution/dashboard'
          : '/startup/dashboard'
      );
    } catch (err) {
      if (err instanceof StartupApiError) {
        setError(inviteToken
          ? `Your account was created, but the invitation could not be accepted: ${err.message}`
          : `Your account was created, but workspace setup did not complete: ${err.message}. Sign in to try again.`);
      } else if (err instanceof AuthApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(inviteToken
          ? `Your account was created, but the invitation could not be accepted: ${err.message}`
          : err.message);
      } else {
        setError('Unable to create your account right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthenticated && !inviteToken && currentUser.workspaceType) {
    return (
      <Navigate
        to={currentUser.workspaceType === 'INSTITUTION' ? '/institution/dashboard' : '/startup/dashboard'}
        replace
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F5F0]">
      <div className="hidden lg:flex lg:w-5/12 bg-[#16213A] text-white p-12 flex-col justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-6 h-6 rounded bg-white text-[#16213A] flex items-center justify-center font-bold text-xs">
            G
          </div>
          <span className="text-sm font-semibold tracking-tight text-white">Grant Ledger</span>
        </div>

        <div className="max-w-md my-auto">
          <h1 className="text-3xl font-serif font-normal leading-tight text-white mb-4">
            {inviteToken ? 'Join your workspace' : 'Create your account and workspace'}
          </h1>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            {inviteToken
              ? 'Create your account to join the workspace you were invited to.'
              : 'Your startup workspace is created automatically from your registration details.'}
          </p>
          <div className="mt-8 space-y-3">
            {[
              'Track grants, tranches, and milestones',
              'Maintain a double-entry ledger and evidence vault',
              inviteToken ? 'Accept your workspace invitation' : 'Start using your startup workspace',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-xs text-[#E2E8F0]">
                <CheckCircle2 className="w-4 h-4 text-[#8FD3D1] shrink-0" />
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-[#94A3B8]">
          Your session token is issued immediately after registration.
        </div>
      </div>

      <div className="w-full lg:w-7/12 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-lg space-y-5">
          <div>
            <h2 className="text-3xl font-serif font-normal text-[#16213A] tracking-tight">
              {inviteToken ? 'Create your account' : 'Create your account and workspace'}
            </h2>
            <p className="text-[11px] text-[#5A6275] mt-1">
              {inviteToken
                ? 'Enter your name, email, and a secure password to join your invited workspace.'
                : 'Enter your name, email, and a secure password. Your startup workspace will be created automatically from your name.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#F7C6C2] text-xs text-[#9B1C1C] flex items-start gap-2.5">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#16213A] font-medium mb-1">Full name</label>
              <input
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>

            <div>
              <label className="block text-[#16213A] font-medium mb-1">Email address</label>
              <input
                type="email"
                required
                autoComplete="email"
                readOnly={Boolean(searchParams.get('email'))}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@organization.com"
                className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] read-only:bg-[#F7F5F0] focus:outline-none focus:border-[#0E6466]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#16213A] font-medium mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3 py-2 pr-10 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#5A6275] hover:text-[#0E6466]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 flex gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <span
                        key={level}
                        className={`h-1 flex-1 rounded-full ${level <= passwordScore ? passwordColors[passwordScore] : 'bg-[#ECEAE4]'}`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-[#5A6275] w-16 text-right">{passwordLabels[passwordScore]}</span>
                </div>
              </div>
              <div>
                <label className="block text-[#16213A] font-medium mb-1">Confirm password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-3 py-2 bg-white border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
                />
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1.5 text-[10px] text-[#9B1C1C]">Passwords do not match.</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="register-terms"
                checked={acceptTerms}
                onChange={(event) => setAcceptTerms(event.target.checked)}
                className="mt-0.5 rounded border-[#DDD8CC] text-[#0E6466] focus:ring-[#0E6466]"
              />
              <label htmlFor="register-terms" className="text-[11px] text-[#5A6275] cursor-pointer leading-relaxed">
                I confirm my account details are accurate and agree to the workspace access and audit terms.
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-[#0E6466] hover:bg-[#0A4F51] disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-xs rounded-md shadow-sm transition flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-[11px] text-[#5A6275] text-center">
            Already have an account?{' '}
            <Link
              to={inviteToken
                ? `/auth/login?inviteToken=${encodeURIComponent(inviteToken)}&email=${encodeURIComponent(email.trim())}`
                : '/auth/login'}
              className="text-[#0E6466] hover:underline font-medium"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { sendEmail } = useApp();

  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'REQUEST' | 'SENT' | 'RESET' | 'DONE'>('REQUEST');
  const [error, setError] = useState<string | null>(null);
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSendRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid corporate email address.');
      return;
    }
    setError(null);
    const token = `RST-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setRecoveryToken(token);
    sendEmail({
      to: trimmed,
      from: 'security@grantledger.app',
      subject: 'Grant Ledger · Password reset instructions',
      body: `We received a password reset request for ${trimmed}.\n\nRecovery Token: ${token}\nValid for 30 minutes.\n\nIf you did not request this reset, contact your workspace administrator.`,
      category: 'PASSWORD_RESET',
      actionLink: '/auth/forgot',
      actionLabel: 'Reset Password',
    });
    setStep('SENT');
  };

  const handleCompleteReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    sendEmail({
      to: email.trim(),
      from: 'security@grantledger.app',
      subject: 'Grant Ledger · Your password has been updated',
      body: `Security notice: The password for ${email.trim()} was changed successfully.`,
      category: 'PASSWORD_RESET',
      actionLink: '/auth/login',
      actionLabel: 'Sign In',
    });
    setStep('DONE');
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6 text-xs">
      <div className="w-full max-w-md bg-white border border-[#DDD8CC] rounded-lg p-8 shadow-ledger space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-serif text-[#16213A]">Reset Password</h2>
          <Link to="/auth/login" className="text-[#0E6466] hover:underline font-medium">
            Back to Sign in
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-[#FBE6E4] border border-[#F7C6C2] text-[#9B1C1C] flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'REQUEST' && (
          <form onSubmit={handleSendRecovery} className="space-y-4">
            <p className="text-[#5A6275] leading-relaxed">
              Enter your corporate email address to receive a secure recovery token.
            </p>
            <div>
              <label className="block text-[#16213A] font-medium mb-1">Work email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full p-2.5 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#0E6466] hover:bg-[#0A4F51] text-white rounded-md font-medium transition flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Send Recovery Link</span>
            </button>
          </form>
        )}

        {step === 'SENT' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-[#E4F1E8] border border-[#C8E4D1] text-[#1D5E3A] space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Recovery email dispatched</span>
              </div>
              <p className="text-[11px]">
                Sent password reset instructions to <strong className="font-mono">{email}</strong> with token <strong className="font-mono">{recoveryToken}</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setStep('RESET')}
              className="w-full py-2.5 bg-[#0E6466] hover:bg-[#0A4F51] text-white rounded-md font-medium transition"
            >
              Open Recovery Link & Set New Password
            </button>

            <button
              type="button"
              onClick={() => setStep('REQUEST')}
              className="w-full py-2 border border-[#DDD8CC] rounded-md text-[#5A6275] hover:bg-[#F1EEE7]"
            >
              Use a different email
            </button>
          </div>
        )}

        {step === 'RESET' && (
          <form onSubmit={handleCompleteReset} className="space-y-4">
            <p className="text-[#5A6275]">
              Resetting password for <strong className="font-mono text-[#16213A]">{email}</strong> (Token: <span className="font-mono">{recoveryToken}</span>)
            </p>
            <div>
              <label className="block text-[#16213A] font-medium mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full p-2.5 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>
            <div>
              <label className="block text-[#16213A] font-medium mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-2.5 border border-[#DDD8CC] rounded-md text-[#16213A] focus:outline-none focus:border-[#0E6466]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#0E6466] hover:bg-[#0A4F51] text-white rounded-md font-medium transition"
            >
              Update Password
            </button>
          </form>
        )}

        {step === 'DONE' && (
          <div className="space-y-4 text-center py-2">
            <div className="w-10 h-10 rounded-full bg-[#E4F1E8] text-[#1D5E3A] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-[#16213A] font-medium">
              Password updated for {email}. Confirmation email sent.
            </p>
            <button
              type="button"
              onClick={() => navigate('/auth/login')}
              className="w-full py-2.5 bg-[#0E6466] hover:bg-[#0A4F51] text-white rounded-md font-medium transition"
            >
              Continue to Sign in
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
