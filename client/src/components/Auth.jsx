import { useState } from 'react';
import { supabase } from '../lib/supabase';
import posthog from '../lib/posthog';

const VERCEL_URL = 'https://purified-sciences-protocol.vercel.app';

const ERROR_MAP = {
  'Invalid login credentials': 'Incorrect email or password. Please try again.',
  'Email not confirmed': 'Please check your email to confirm your account before signing in.',
  'User already registered': 'An account with this email already exists. Try logging in instead.',
  'Password should be at least 6 characters': 'Password must be at least 6 characters.',
  'email rate limit exceeded': 'Too many emails sent. Check your spam folder or wait a few minutes and try again.',
  'over_email_send_rate_limit': 'Too many emails sent. Check your spam folder or wait a few minutes and try again.',
  'rate limit': 'Too many attempts. Check your spam folder or wait a few minutes and try again.',
  'For security purposes': 'Please wait a moment before trying again.',
};

function friendlyError(msg) {
  if (!msg) return 'Something went wrong. Please try again.';
  for (const [key, val] of Object.entries(ERROR_MAP)) {
    if (msg.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return msg.charAt(0).toUpperCase() + msg.slice(1);
}

export default function Auth() {
  const [activeTab, setActiveTab] = useState('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [showResend, setShowResend] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setShowResend(false);

    if (activeTab === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (activeTab === 'signup') {
        posthog.capture('signup_attempted');
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: VERCEL_URL }
        });
        if (signUpError) throw signUpError;
        // Save full_name to users table if provided
        if (signUpData?.user && fullName.trim()) {
          await supabase.from('users').upsert({
            id: signUpData.user.id,
            full_name: fullName.trim(),
            email: signUpData.user.email,
          });
        }
        setSuccess('Account created! Check your inbox and click the confirmation link to continue. Email may take a few minutes to arrive — check your spam folder if you don\'t see it.');
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
          posthog.capture('login_failed', { reason: signInError.message });
          if (signInError.message?.toLowerCase().includes('not confirmed')) {
            setShowResend(true);
          }
          throw signInError;
        }
        posthog.capture('login_success');
        posthog.identify(email, { email });
      }
    } catch (err) {
      setError(friendlyError(err.message));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResendLoading(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: VERCEL_URL }
    });
    setResendLoading(false);
    if (error) {
      setError(friendlyError(error.message));
    } else {
      setSuccess('Confirmation email resent. Check your inbox — it may take a few minutes. Check your spam folder too.');
      setShowResend(false);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: VERCEL_URL,
    });
    setLoading(false);
    if (error) {
      setError(friendlyError(error.message));
    } else {
      setForgotSent(true);
    }
  }

  const s = {
    container: {
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '40px 24px',
      background: '#060F1A', fontFamily: 'Inter, sans-serif',
      height: '100%',
    },
    logoContainer: { marginBottom: 36, textAlign: 'center' },
    logoText: { fontSize: 26, fontWeight: 800, color: '#E6EDF3', letterSpacing: '-0.5px', margin: 0 },
    subtitle: { fontSize: 11, fontWeight: 700, color: '#00E7C3', letterSpacing: '4px', marginTop: 5 },
    tabRow: {
      display: 'flex', width: '100%', maxWidth: 340,
      borderRadius: 12, background: '#0B1929', padding: 4, marginBottom: 24,
    },
    tab: (active) => ({
      flex: 1, padding: '10px 0', border: 'none', borderRadius: 10,
      cursor: 'pointer', fontSize: 14, fontWeight: 600,
      fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
      background: active ? '#027fff' : 'transparent',
      color: active ? '#fff' : '#4A6A8A',
    }),
    form: { width: '100%', maxWidth: 340, display: 'flex', flexDirection: 'column', gap: 12 },
    input: {
      width: '100%', padding: '13px 16px', background: '#0B1929',
      border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12,
      color: '#E6EDF3', fontSize: 15, fontFamily: 'Inter, sans-serif',
      outline: 'none', boxSizing: 'border-box',
    },
    btn: (col) => ({
      width: '100%', padding: '14px 0', background: col || '#027fff',
      border: 'none', borderRadius: 12, color: '#fff', fontSize: 15,
      fontWeight: 700, fontFamily: 'Inter, sans-serif',
      cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4,
      opacity: loading ? 0.7 : 1, transition: 'all 0.2s',
    }),
    errorBox: {
      background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.3)',
      borderRadius: 10, padding: '10px 14px', color: '#FF4757',
      fontSize: 13, textAlign: 'center', lineHeight: 1.5,
    },
    successBox: {
      background: 'rgba(0,231,195,0.08)', border: '1px solid rgba(0,231,195,0.25)',
      borderRadius: 10, padding: '10px 14px', color: '#00E7C3',
      fontSize: 13, textAlign: 'center', lineHeight: 1.5,
    },
    infoBox: {
      background: 'rgba(2,127,255,0.08)', border: '1px solid rgba(2,127,255,0.2)',
      borderRadius: 10, padding: '8px 14px', color: '#7AADFF',
      fontSize: 12, textAlign: 'center', lineHeight: 1.5,
    },
    forgotLink: {
      background: 'none', border: 'none', color: '#4A6A8A',
      fontSize: 12, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
      textDecoration: 'underline', marginTop: 4, alignSelf: 'flex-end',
    },
    resendBtn: {
      background: 'rgba(2,127,255,0.1)', border: '1px solid rgba(2,127,255,0.3)',
      borderRadius: 8, padding: '8px 14px', color: '#027fff',
      fontSize: 12, fontWeight: 600, cursor: 'pointer',
      fontFamily: 'Inter, sans-serif', marginTop: 4,
    },
    divider: { height: 1, background: 'rgba(255,255,255,0.06)', margin: '8px 0' },
  };

  // Forgot password view
  if (showForgot) {
    return (
      <div style={s.container}>
        <div style={s.logoContainer}>
          <h1 style={s.logoText}>Purified Sciences</h1>
          <div style={s.subtitle}>PROTOCOL</div>
        </div>
        {forgotSent ? (
          <div style={{ ...s.successBox, maxWidth: 340 }}>
            Password reset email sent. Check your inbox and follow the link to reset your password. Email may take a few minutes to arrive — check your spam folder if you don't see it.
          </div>
        ) : (
          <form style={s.form} onSubmit={handleForgotPassword}>
            <p style={{ color: '#8B949E', fontSize: 13, textAlign: 'center', margin: '0 0 8px' }}>
              Enter your email and we'll send a reset link.
            </p>
            <input
              type="email" placeholder="Email address"
              value={forgotEmail} onChange={e => setForgotEmail(e.target.value)}
              required style={s.input}
            />
            {error && <div style={s.errorBox}>{error}</div>}
            <button type="submit" style={s.btn()} disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <button type="button" style={s.forgotLink} onClick={() => { setShowForgot(false); setError(''); }}>
              ← Back to login
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div style={s.container}>
      <div style={s.logoContainer}>
        <h1 style={s.logoText}>Purified Sciences</h1>
        <div style={s.subtitle}>PROTOCOL</div>
      </div>

      <div style={s.tabRow}>
        <button style={s.tab(activeTab === 'signup')} onClick={() => { setActiveTab('signup'); setError(''); setSuccess(''); setShowResend(false); }}>
          Sign Up
        </button>
        <button style={s.tab(activeTab === 'login')} onClick={() => { setActiveTab('login'); setError(''); setSuccess(''); setShowResend(false); }}>
          Log In
        </button>
      </div>

      <form style={s.form} onSubmit={handleSubmit}>
        {activeTab === 'signup' && (
          <input
            type="text" placeholder="Full Name"
            value={fullName} onChange={e => setFullName(e.target.value)}
            style={s.input}
          />
        )}
        <input
          type="email" placeholder="Email address"
          value={email} onChange={e => setEmail(e.target.value)}
          required style={s.input}
        />
        <input
          type="password" placeholder="Password (min 6 characters)"
          value={password} onChange={e => setPassword(e.target.value)}
          required minLength={6} style={s.input}
        />
        {activeTab === 'signup' && (
          <>
            <input
              type="password" placeholder="Confirm password"
              value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
              required style={s.input}
            />
            <div style={s.infoBox}>
              📧 After signing up, check your inbox for a confirmation email. It may take a few minutes — check your spam folder too.
            </div>
          </>
        )}

        {error && <div style={s.errorBox}>{error}</div>}
        {success && <div style={s.successBox}>{success}</div>}

        {showResend && (
          <button type="button" style={s.resendBtn} onClick={handleResend} disabled={resendLoading}>
            {resendLoading ? 'Sending...' : '📧 Resend confirmation email'}
          </button>
        )}

        {activeTab === 'login' && (
          <button type="button" style={s.forgotLink} onClick={() => { setShowForgot(true); setForgotEmail(email); setError(''); }}>
            Forgot password?
          </button>
        )}

        <button type="submit" style={s.btn()} disabled={loading}>
          {loading
            ? (activeTab === 'signup' ? 'Creating Account...' : 'Signing In...')
            : (activeTab === 'signup' ? 'Create Account' : 'Sign In')
          }
        </button>
      </form>
    </div>
  );
}
