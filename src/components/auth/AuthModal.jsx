import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import { useGoogleLogin } from '@react-oauth/google';
import { X, Eye, EyeOff, Store, AlertCircle, LogIn, UserPlus } from 'lucide-react';
import { isValidEmail, useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';

function GoogleGIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function AuthModal({ open, onClose }) {
  const { loginWithEmail, registerWithEmail, loginWithGoogle } = useAuth();
  const { notify } = useStore();

  const [activeTab, setActiveTab] = useState('signin');
  const [googleLoading, setGoogleLoading] = useState(false);

  // Sign In state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPass, setShowSignInPass] = useState(false);
  const [signInError, setSignInError] = useState('');

  // Create Account state
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regErrors, setRegErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [regSubmitError, setRegSubmitError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSignInError('');
    setRegSubmitError('');
    setRegErrors({});
    setTouched({});
    setGoogleLoading(false);
  }, [open]);

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true);
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        if (!res.ok) {
          throw new Error('Failed to fetch Google user profile');
        }
        const profile = await res.json();
        const result = loginWithGoogle({
          email: profile.email,
          name: profile.name,
          picture: profile.picture,
        });

        if (!result.ok) {
          notify('Google sign-in failed', result.error || 'Could not sign in.', 'error');
          return;
        }

        notify(
          result.isNewUser ? 'Store workspace created' : 'Signed in with Google',
          result.isNewUser
            ? 'Welcome! Your empty store workspace is ready.'
            : `Loaded ${result.user.storeName} workspace.`
        );
        onClose();
      } catch {
        notify('Google sign-in failed', 'Google sign-in failed. Please try again.', 'error');
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => {
      setGoogleLoading(false);
      notify('Google sign-in failed', 'Google sign-in failed. Please try again.', 'error');
    },
    onNonOAuthError: () => {
      setGoogleLoading(false);
    },
  });

  const handleGoogleButtonClick = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || clientId === 'YOUR_GOOGLE_CLIENT_ID_HERE') {
      const msg =
        'Google Client ID is not configured yet. Add VITE_GOOGLE_CLIENT_ID in your .env file.';
      setSignInError(msg);
      setRegSubmitError(msg);
      notify('Google OAuth setup required', msg, 'warning');
      return;
    }
    setGoogleLoading(true);
    googleLogin();
  };

  const validateRegisterField = (field, values) => {
    switch (field) {
      case 'fullName':
        return values.fullName.trim() ? '' : 'Full name is required.';
      case 'storeName':
        return values.storeName.trim() ? '' : 'Store name is required.';
      case 'regEmail':
        return isValidEmail(values.regEmail)
          ? ''
          : 'Enter a valid email address (e.g. you@gmail.com).';
      case 'regPassword':
        return values.regPassword.length >= 6
          ? ''
          : 'Password must be at least 6 characters.';
      case 'regConfirm':
        return values.regConfirm === values.regPassword
          ? ''
          : 'Passwords do not match.';
      default:
        return '';
    }
  };

  const handleRegBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const values = { fullName, storeName, regEmail, regPassword, regConfirm };
    const msg = validateRegisterField(field, values);
    setRegErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleSignInSubmit = (e) => {
    e.preventDefault();
    setSignInError('');

    const res = loginWithEmail(signInEmail, signInPassword);
    if (!res.ok) {
      setSignInError(res.error);
      return;
    }

    notify('Signed in', `Welcome back to ${res.user.storeName}.`);
    setSignInEmail('');
    setSignInPassword('');
    onClose();
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setRegSubmitError('');

    const values = { fullName, storeName, regEmail, regPassword, regConfirm };
    const fields = ['fullName', 'storeName', 'regEmail', 'regPassword', 'regConfirm'];
    const nextErrors = {};
    const nextTouched = {};

    fields.forEach((f) => {
      nextTouched[f] = true;
      const msg = validateRegisterField(f, values);
      if (msg) nextErrors[f] = msg;
    });

    setTouched(nextTouched);
    setRegErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const res = registerWithEmail({
      fullName,
      storeName,
      email: regEmail,
      password: regPassword,
    });

    if (!res.ok) {
      setRegSubmitError(res.error);
      return;
    }

    notify('Store workspace created', 'Welcome! Your empty store workspace is ready.');
    setFullName('');
    setStoreName('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirm('');
    onClose();
  };

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-borderc bg-card text-maintext shadow-2xl focus:outline-none max-h-[92vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-borderc px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-contrast">
                <Store className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <Dialog.Title className="text-base font-bold text-maintext leading-tight">
                  Your Store Workspace
                </Dialog.Title>
                <Dialog.Description className="text-xs text-mutedtext">
                  Sign in or create a clean workspace for your own inventory &amp; bills
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close authentication modal"
                className="rounded-lg p-1.5 text-mutedtext hover:bg-subtle hover:text-maintext transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          {/* Body */}
          <div className="overflow-y-auto p-6">
            <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
              <Tabs.List
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1.5 rounded-xl bg-subtle p-1 border border-borderc mb-5"
              >
                <Tabs.Trigger
                  value="signin"
                  className="rounded-lg px-3 py-2 text-xs font-bold transition-colors data-[state=active]:bg-card data-[state=active]:text-maintext data-[state=active]:shadow-sm data-[state=inactive]:text-mutedtext data-[state=inactive]:hover:text-maintext"
                >
                  Sign In
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="register"
                  className="rounded-lg px-3 py-2 text-xs font-bold transition-colors data-[state=active]:bg-card data-[state=active]:text-maintext data-[state=active]:shadow-sm data-[state=inactive]:text-mutedtext data-[state=inactive]:hover:text-maintext"
                >
                  Create Store Account
                </Tabs.Trigger>
              </Tabs.List>

              {/* SIGN IN TAB */}
              <Tabs.Content value="signin" className="space-y-4 focus:outline-none">
                <form onSubmit={handleSignInSubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="signin-email"
                      className="block text-xs font-semibold text-mutedtext mb-1.5"
                    >
                      Gmail ID
                    </label>
                    <input
                      id="signin-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      spellCheck={false}
                      required
                      value={signInEmail}
                      onChange={(e) => {
                        setSignInEmail(e.target.value);
                        if (signInError) setSignInError('');
                      }}
                      placeholder="owner@gmail.com"
                      className="w-full rounded-lg border border-borderc bg-subtle px-3.5 py-2.5 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signin-password"
                      className="block text-xs font-semibold text-mutedtext mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="signin-password"
                        name="password"
                        type={showSignInPass ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={signInPassword}
                        onChange={(e) => {
                          setSignInPassword(e.target.value);
                          if (signInError) setSignInError('');
                        }}
                        placeholder="Enter your password"
                        className="w-full rounded-lg border border-borderc bg-subtle pl-3.5 pr-10 py-2.5 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignInPass((v) => !v)}
                        aria-label={showSignInPass ? 'Hide password' : 'Show password'}
                        aria-pressed={showSignInPass}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-mutedtext hover:text-maintext"
                      >
                        {showSignInPass ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {signInError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg bg-[var(--badge-danger-bg)] px-3 py-2.5 text-xs font-medium text-[var(--badge-danger-text)]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{signInError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="rf-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-contrast hover:bg-primary-hover transition-colors"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Sign In
                  </button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-borderc" />
                  <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-mutedtext">
                    or
                  </span>
                  <div className="flex-grow border-t border-borderc" />
                </div>

                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleButtonClick}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-borderc bg-card px-4 py-2.5 text-sm font-semibold text-maintext hover:bg-subtle disabled:opacity-60 transition-colors"
                >
                  <GoogleGIcon className="h-4 w-4" />
                  {googleLoading ? 'Opening Google...' : 'Continue with Google'}
                </button>
              </Tabs.Content>

              {/* CREATE STORE ACCOUNT TAB */}
              <Tabs.Content value="register" className="space-y-4 focus:outline-none">
                <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-fullname"
                        className="block text-xs font-semibold text-mutedtext mb-1"
                      >
                        Full Name *
                      </label>
                      <input
                        id="reg-fullname"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        required
                        value={fullName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFullName(val);
                          if (touched.fullName) {
                            setRegErrors((prev) => ({
                              ...prev,
                              fullName: val.trim() ? '' : 'Full name is required.',
                            }));
                          }
                        }}
                        onBlur={() => handleRegBlur('fullName')}
                        aria-invalid={Boolean(regErrors.fullName)}
                        aria-describedby={regErrors.fullName ? 'reg-fullname-err' : undefined}
                        placeholder="Rajesh Sharma"
                        className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                      />
                      {regErrors.fullName && (
                        <p
                          id="reg-fullname-err"
                          className="mt-1 flex items-center gap-1 text-[11px] text-[var(--badge-danger-text)]"
                        >
                          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {regErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-storename"
                        className="block text-xs font-semibold text-mutedtext mb-1"
                      >
                        Store Name *
                      </label>
                      <input
                        id="reg-storename"
                        name="storeName"
                        type="text"
                        autoComplete="organization"
                        required
                        value={storeName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setStoreName(val);
                          if (touched.storeName) {
                            setRegErrors((prev) => ({
                              ...prev,
                              storeName: val.trim() ? '' : 'Store name is required.',
                            }));
                          }
                        }}
                        onBlur={() => handleRegBlur('storeName')}
                        aria-invalid={Boolean(regErrors.storeName)}
                        aria-describedby={regErrors.storeName ? 'reg-storename-err' : undefined}
                        placeholder="Sharma General Store"
                        className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                      />
                      {regErrors.storeName && (
                        <p
                          id="reg-storename-err"
                          className="mt-1 flex items-center gap-1 text-[11px] text-[var(--badge-danger-text)]"
                        >
                          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {regErrors.storeName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-semibold text-mutedtext mb-1"
                    >
                      Gmail ID *
                    </label>
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      spellCheck={false}
                      required
                      value={regEmail}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRegEmail(val);
                        if (touched.regEmail) {
                          setRegErrors((prev) => ({
                            ...prev,
                            regEmail: isValidEmail(val)
                              ? ''
                              : 'Enter a valid email address (e.g. you@gmail.com).',
                          }));
                        }
                      }}
                      onBlur={() => handleRegBlur('regEmail')}
                      aria-invalid={Boolean(regErrors.regEmail)}
                      aria-describedby={regErrors.regEmail ? 'reg-email-err' : undefined}
                      placeholder="sharmastore@gmail.com"
                      className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                    />
                    {regErrors.regEmail && (
                      <p
                        id="reg-email-err"
                        className="mt-1 flex items-center gap-1 text-[11px] text-[var(--badge-danger-text)]"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {regErrors.regEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-semibold text-mutedtext mb-1"
                    >
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        id="reg-password"
                        name="newPassword"
                        type={showRegPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={6}
                        required
                        value={regPassword}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRegPassword(val);
                          if (touched.regPassword) {
                            setRegErrors((prev) => ({
                              ...prev,
                              regPassword:
                                val.length >= 6
                                  ? ''
                                  : 'Password must be at least 6 characters.',
                            }));
                          }
                          if (touched.regConfirm) {
                            setRegErrors((prev) => ({
                              ...prev,
                              regConfirm:
                                regConfirm === val ? '' : 'Passwords do not match.',
                            }));
                          }
                        }}
                        onBlur={() => handleRegBlur('regPassword')}
                        aria-invalid={Boolean(regErrors.regPassword)}
                        aria-describedby={regErrors.regPassword ? 'reg-pass-err' : undefined}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-lg border border-borderc bg-subtle pl-3 pr-10 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass((v) => !v)}
                        aria-label={showRegPass ? 'Hide password' : 'Show password'}
                        aria-pressed={showRegPass}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-mutedtext hover:text-maintext"
                      >
                        {showRegPass ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {regErrors.regPassword && (
                      <p
                        id="reg-pass-err"
                        className="mt-1 flex items-center gap-1 text-[11px] text-[var(--badge-danger-text)]"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {regErrors.regPassword}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm"
                      className="block text-xs font-semibold text-mutedtext mb-1"
                    >
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <input
                        id="reg-confirm"
                        name="confirmPassword"
                        type={showRegConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={regConfirm}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRegConfirm(val);
                          if (touched.regConfirm) {
                            setRegErrors((prev) => ({
                              ...prev,
                              regConfirm:
                                val === regPassword ? '' : 'Passwords do not match.',
                            }));
                          }
                        }}
                        onBlur={() => handleRegBlur('regConfirm')}
                        aria-invalid={Boolean(regErrors.regConfirm)}
                        aria-describedby={regErrors.regConfirm ? 'reg-confirm-err' : undefined}
                        placeholder="Re-enter password"
                        className="w-full rounded-lg border border-borderc bg-subtle pl-3 pr-10 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirm((v) => !v)}
                        aria-label={
                          showRegConfirm ? 'Hide confirm password' : 'Show confirm password'
                        }
                        aria-pressed={showRegConfirm}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-mutedtext hover:text-maintext"
                      >
                        {showRegConfirm ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {regErrors.regConfirm && (
                      <p
                        id="reg-confirm-err"
                        className="mt-1 flex items-center gap-1 text-[11px] text-[var(--badge-danger-text)]"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {regErrors.regConfirm}
                      </p>
                    )}
                  </div>

                  {regSubmitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg bg-[var(--badge-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--badge-danger-text)]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{regSubmitError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="rf-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-contrast hover:bg-primary-hover transition-colors"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Create Store Account
                  </button>
                </form>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-borderc" />
                  <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-mutedtext">
                    or
                  </span>
                  <div className="flex-grow border-t border-borderc" />
                </div>

                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleButtonClick}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-borderc bg-card px-4 py-2.5 text-sm font-semibold text-maintext hover:bg-subtle disabled:opacity-60 transition-colors"
                >
                  <GoogleGIcon className="h-4 w-4" />
                  {googleLoading ? 'Opening Google...' : 'Continue with Google'}
                </button>
              </Tabs.Content>
            </Tabs.Root>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
