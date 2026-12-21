import React, { useState, useEffect } from 'react';
import { Lock, Mail, User as UserIcon, Phone, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useBsams } from '../../context/BsamsContext';
import { generateDemoOtp } from '../../lib/businessRules';
import { Modal } from '../ui/Primitives';

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalView,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    resetPassword,
    state,
    switchDemoRole,
    t,
  } = useBsams();

  const [identifier, setIdentifier] = useState('+251 912 345 678');
  const [phone, setPhone] = useState('+251 9');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [name, setName] = useState('');
  const [otpStage, setOtpStage] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setSuccess(null);
    setOtpStage(false);
    setOtpInput('');
    setGeneratedOtp('');
  }, [authModalView, isAuthModalOpen]);

  const handleRequestOtp = () => {
    setError(null);
    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setError('Please enter a valid Ethiopian phone number (e.g., +251 912 345 678).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    const code = generateDemoOtp();
    setGeneratedOtp(code);
    setOtpStage(true);
    setSuccess(`Verification code sent to ${phone}. Demo OTP: ${code}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (authModalView === 'login') {
      const res = login(identifier, password);
      if (!res.ok) setError(res.error || 'Login failed.');
      return;
    }

    if (authModalView === 'register') {
      if (!otpStage) {
        handleRequestOtp();
        return;
      }
      if (otpInput.trim() !== generatedOtp) {
        setError(`Invalid OTP code. Please enter ${generatedOtp}.`);
        return;
      }
      const res = register({ name, phone, email: email.trim() || undefined, password, phoneVerified: true });
      if (!res.ok) setError(res.error || 'Registration failed.');
      return;
    }

    // Password reset
    const res = resetPassword(identifier, password);
    if (!res.ok) {
      setError(res.error || 'Password reset failed.');
    } else {
      setSuccess('Password updated! Sign in with your phone number and new password.');
    }
  };

  const title =
    authModalView === 'login'
      ? `${t.signIn} — ${state.salonSettings.salonName}`
      : authModalView === 'register'
        ? t.register
        : t.resetPassword;

  const subtitle =
    authModalView === 'register'
      ? 'Phone verification required. Email is strictly optional.'
      : 'Use your registered Ethiopian phone number (or optional email).';

  return (
    <Modal open={isAuthModalOpen} onClose={closeAuthModal} title={title} subtitle={subtitle} maxWidth="max-w-md">
      <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg mb-5">
        {(['login', 'register', 'reset'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => openAuthModal(tab)}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              authModalView === tab
                ? 'bg-white dark:bg-neutral-900 text-[#800020] dark:text-[#f8b4c4] shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            {tab === 'login' ? t.signIn : tab === 'register' ? t.register : t.resetPassword}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-[#FDF2F4] dark:bg-[#800020]/30 border border-[#F2D0D7] dark:border-[#800020]/60 text-xs text-[#800020] dark:text-[#f8b4c4]">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="mb-4 flex items-start gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {authModalView === 'register' && !otpStage && (
          <>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.fullName}</label>
              <div className="relative">
                <UserIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Tigist Alemu"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.phoneRequired}</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#800020] dark:text-[#f8b4c4]" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 912 345 678"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">{t.emailOptional}</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
                />
              </div>
            </div>
          </>
        )}

        {authModalView === 'register' && otpStage && (
          <div className="space-y-3 p-4 rounded-xl bg-[#FDF2F4] dark:bg-[#800020]/20 border border-[#F2D0D7] dark:border-[#800020]/50">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#800020] dark:text-[#f8b4c4]">
              <ShieldCheck size={16} />
              <span>{t.verifyPhone}</span>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-300">
              Enter the 6-digit code sent to <strong className="tabular-nums">{phone}</strong>.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder={t.enterOtp}
              className="w-full px-3 py-2.5 text-center text-lg font-semibold tracking-[0.35em] tabular-nums bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
            />
            <button
              type="button"
              onClick={() => setOtpStage(false)}
              className="text-[11px] font-medium text-[#800020] dark:text-[#f8b4c4] underline"
            >
              Change phone number
            </button>
          </div>
        )}

        {authModalView !== 'register' && (
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Phone Number <span className="text-neutral-400 font-normal">(or optional Email)</span>
            </label>
            <div className="relative">
              <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="+251 912 345 678"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
              />
            </div>
          </div>
        )}

        {!(authModalView === 'register' && otpStage) && (
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              {authModalView === 'reset' ? 'New Password' : t.passwordLabel}
            </label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:border-[#800020]"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-2.5 px-4 bg-[#800020] hover:bg-[#5A0016] text-white text-sm font-medium rounded-lg transition-colors"
        >
          {authModalView === 'login'
            ? t.signIn
            : authModalView === 'register'
              ? otpStage
                ? t.confirmOtp
                : t.sendOtp
              : t.resetPassword}
        </button>
      </form>

      {authModalView === 'login' && (
        <div className="mt-6 pt-5 border-t border-neutral-200 dark:border-neutral-800">
          <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mb-2.5">
            Instant Demo Switch (password: password123)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(['customer', 'stylist', 'admin'] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => switchDemoRole(role)}
                className="py-2 px-2 text-xs font-medium capitalize text-[#800020] dark:text-[#f8b4c4] bg-[#FDF2F4] dark:bg-[#800020]/25 hover:bg-[#800020] hover:text-white rounded-lg border border-[#F2D0D7] dark:border-[#800020]/50 transition-colors"
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
