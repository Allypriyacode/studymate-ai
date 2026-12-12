import { useEffect, useState } from 'react';
import { AuthContext, supabase } from '../services/auth.js';

function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setErrorMessage('Could not restore your sign-in session. Please sign in again.');
      setSession(data?.session ?? null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setErrorMessage('');
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!supabase) return;

    setIsSubmitting(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = mode === 'sign-up'
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) throw result.error;
      if (result.data.session) {
        setSession(result.data.session);
      } else {
        setStatusMessage('Account created. Check your email to confirm it, then sign in.');
        setMode('sign-in');
        setPassword('');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setErrorMessage('Could not sign out. Please try again.');
  }

  if (isLoading) {
    return <main className="auth-page"><p role="status">Checking your sign-in…</p></main>;
  }

  if (!supabase) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>Authentication setup required</h1>
          <p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in the frontend environment, and set <code>SUPABASE_URL</code> in the backend environment.</p>
        </section>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <p className="eyebrow">StudyMate AI</p>
          <h1>{mode === 'sign-in' ? 'Sign in to your study space' : 'Create your account'}</h1>
          <p className="page-subtitle">Sign in to use StudyMate’s AI study features.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="form-field">
              <span>Email</span>
              <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="form-field">
              <span>Password</span>
              <input
                type="password"
                autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {errorMessage && <p className="auth-message error" role="alert">{errorMessage}</p>}
            {statusMessage && <p className="auth-message" role="status">{statusMessage}</p>}
            <button type="submit" className="primary-button" disabled={isSubmitting}>
              {isSubmitting ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <button
            type="button"
            className="auth-mode-toggle"
            onClick={() => {
              setMode((current) => current === 'sign-in' ? 'sign-up' : 'sign-in');
              setErrorMessage('');
              setStatusMessage('');
            }}
          >
            {mode === 'sign-in' ? 'New to StudyMate? Create an account' : 'Already have an account? Sign in'}
          </button>
        </section>
      </main>
    );
  }

  return (
    <>
      <div className="auth-session-bar">
        <span>Signed in as {session.user.email}</span>
        <button type="button" onClick={handleSignOut}>Sign out</button>
      </div>
      {errorMessage && <p className="auth-message error auth-session-error" role="alert">{errorMessage}</p>}
      <AuthContext.Provider value={session.user.id}>{children}</AuthContext.Provider>
    </>
  );
}

export default AuthGate;
