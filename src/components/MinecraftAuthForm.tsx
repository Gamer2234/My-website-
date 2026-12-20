import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { MinecraftEdition } from '../types/store';

interface MinecraftAuthFormProps {
  onSuccess?: () => void;
  defaultMode?: 'login' | 'register';
}

export const MinecraftAuthForm: React.FC<MinecraftAuthFormProps> = ({
  onSuccess,
  defaultMode = 'login',
}) => {
  const { registerWithEmail, loginWithEmail, signInWithGoogle } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [minecraftIgn, setMinecraftIgn] = useState('');
  const [minecraftEdition, setMinecraftEdition] = useState<MinecraftEdition>('Java');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [discordUsername, setDiscordUsername] = useState('');
  const [email, setEmail] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const cleaned = loginIdentifier.trim();
        if (!cleaned) {
          throw new Error('Please enter your Minecraft username.');
        }
        await loginWithEmail({ identifier: cleaned, password });
      } else {
        const ign = minecraftIgn.trim();
        if (ign.length < 2 || ign.length > 24) {
          throw new Error('Minecraft username must be between 2 and 24 characters.');
        }
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters long.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match. Please re-enter carefully.');
        }
        await registerWithEmail({
          minecraftIgn: ign,
          minecraftEdition,
          displayName: displayName.trim() || ign,
          email: email.trim(),
          discordUsername: discordUsername.trim(),
          password,
        });
      }
      onSuccess?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Google sign-in was blocked by your browser. Please use Minecraft Username & Password above.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0D10] border border-[#242A36]">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setErrorMsg(null);
          }}
          className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
            mode === 'login'
              ? 'bg-[#1A202B] text-[#F5F6F8]'
              : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
          }`}
        >
          Login
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setErrorMsg(null);
          }}
          className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
            mode === 'register'
              ? 'bg-[#1A202B] text-[#F5F6F8]'
              : 'text-[#9AA3B2] hover:text-[#F5F6F8]'
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
        {mode === 'login' ? (
          <div>
            <label
              htmlFor="mc-login-ign"
              className="block text-xs font-medium text-[#D1D6E0] mb-1"
            >
              Minecraft Username
            </label>
            <input
              id="mc-login-ign"
              type="text"
              required
              maxLength={160}
              autoComplete="username"
              value={loginIdentifier}
              onChange={(e) => setLoginIdentifier(e.target.value)}
              placeholder="Enter your Minecraft username (IGN)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div className="sm:col-span-3">
              <label
                htmlFor="mc-register-ign"
                className="block text-xs font-medium text-[#D1D6E0] mb-1"
              >
                Minecraft Username *
              </label>
              <input
                id="mc-register-ign"
                type="text"
                required
                minLength={2}
                maxLength={24}
                autoComplete="username"
                value={minecraftIgn}
                onChange={(e) => setMinecraftIgn(e.target.value)}
                placeholder="e.g. Steve_99"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="mc-register-edition"
                className="block text-xs font-medium text-[#D1D6E0] mb-1"
              >
                Edition
              </label>
              <select
                id="mc-register-edition"
                value={minecraftEdition}
                onChange={(e) =>
                  setMinecraftEdition(e.target.value as MinecraftEdition)
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                <option value="Java">Java</option>
                <option value="Bedrock">Bedrock</option>
              </select>
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="mc-auth-password"
            className="block text-xs font-medium text-[#D1D6E0] mb-1"
          >
            Password{' '}
            {mode === 'register' && <span className="text-[#9AA3B2]">(min 8 chars)</span>}
          </label>
          <div className="relative">
            <input
              id="mc-auth-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={mode === 'register' ? 8 : 1}
              maxLength={128}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#9AA3B2] hover:text-[#F5F6F8]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <>
            <div>
              <label
                htmlFor="mc-auth-confirm-password"
                className="block text-xs font-medium text-[#D1D6E0] mb-1"
              >
                Confirm Password *
              </label>
              <input
                id="mc-auth-confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0D10] border border-[#242A36] text-sm text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              {showOptional
                ? 'Hide optional Discord / Email fields'
                : '+ Add Discord or Email (optional)'}
            </button>

            {showOptional && (
              <div className="space-y-3 rounded-xl border border-[#242A36] bg-[#0B0D10]/70 p-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="mc-display-name"
                      className="block text-xs font-medium text-[#D1D6E0] mb-1"
                    >
                      Display Name
                    </label>
                    <input
                      id="mc-display-name"
                      type="text"
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Defaults to IGN"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mc-discord"
                      className="block text-xs font-medium text-[#D1D6E0] mb-1"
                    >
                      Discord Tag
                    </label>
                    <input
                      id="mc-discord"
                      type="text"
                      maxLength={48}
                      value={discordUsername}
                      onChange={(e) => setDiscordUsername(e.target.value)}
                      placeholder="e.g. apex_player"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="mc-email"
                    className="block text-xs font-medium text-[#D1D6E0] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="mc-email"
                    type="email"
                    maxLength={160}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Optional (you@example.com)"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0D10] border border-[#242A36] text-xs text-[#F5F6F8] placeholder-[#647084] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[46px] px-4 py-3 rounded-xl font-semibold text-sm bg-[var(--accent-primary)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-60"
        >
          {busy
            ? 'Please wait...'
            : mode === 'login'
            ? 'Login with Minecraft Username'
            : 'Create Account'}
        </button>
      </form>

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-[#242A36]" />
        <span className="shrink mx-3 text-[11px] text-[#9AA3B2]">or</span>
        <div className="flex-grow border-t border-[#242A36]" />
      </div>

      <button
        type="button"
        onClick={handleGoogleAuth}
        disabled={busy}
        className="w-full min-h-[40px] px-4 py-2 rounded-xl font-medium text-xs border border-[#242A36] bg-[#141820] text-[#D1D6E0] hover:text-[#F5F6F8] hover:bg-[#1B202B] transition-colors disabled:opacity-60"
      >
        Continue with Google (Desktop Browsers)
      </button>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#242A36] bg-[#141820] p-3 text-xs text-[#9AA3B2] text-left">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
        <span>
          Sign in directly with your Minecraft username and password. Passwords are
          salted and hashed with scrypt on the server.
        </span>
      </div>
    </div>
  );
};
