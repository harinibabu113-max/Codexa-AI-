import { useEffect, useState } from 'react'
import { ArrowRight, Check, Code2, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { login, loginWithGoogle, resetPassword, signUp } from '../auth'
import './AuthScreen.css'

function getAuthErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already exists with this email. Try signing in instead.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'That email and password combination was not recognized.',
    'auth/user-not-found': 'No account was found with that email address.',
    'auth/wrong-password': 'That email and password combination was not recognized.',
    'auth/weak-password': 'Choose a stronger password with at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'A network error interrupted the request. Check your connection and try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before completion.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.',
    'auth/account-exists-with-different-credential': 'An account already exists with this email using another sign-in method.'
  }
  return messages[error?.code] || 'Something went wrong. Please try again.'
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 6)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.73 6C44.43 37.93 46.98 31.84 46.98 24.55Z" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 0)" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.91 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -2)" />
    </svg>
  )
}

function AuthScreen({ initialError = '' }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(initialError)
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (initialError) setError(initialError)
  }, [initialError])

  const isSignup = mode === 'signup'
  const isReset = mode === 'reset'

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (isSignup && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setBusy(true)
    try {
      if (isReset) {
        await resetPassword(email.trim())
        setSuccess('Password reset instructions have been sent to your email.')
      } else if (isSignup) {
        await signUp(email.trim(), password, name.trim())
      } else {
        await login(email.trim(), password)
      }
    } catch (authError) {
      setError(getAuthErrorMessage(authError))
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setSuccess('')
    setBusy(true)
    try {
      await loginWithGoogle()
    } catch (authError) {
      setError(getAuthErrorMessage(authError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase" aria-label="About Codexa AI">
        <div className="auth-brand">
          <span className="auth-brand-mark"><Code2 size={21} /></span>
          <span>Code<span className="auth-brand-accent">xa</span></span>
          <span className="auth-brand-badge">AI</span>
        </div>
        <div className="auth-showcase-copy">
          <div className="auth-eyebrow"><span /> YOUR AI-POWERED WORKSPACE</div>
          <h1>Build better code.<br /><span>Become a better</span><br />developer.</h1>
          <p>Learn, create, and prepare for what’s next with your personal AI coding companion.</p>
          <div className="auth-benefits">
            <div><Check size={15} /><span>Learn programming at your own pace</span></div>
            <div><Check size={15} /><span>Turn ideas into working code</span></div>
            <div><Check size={15} /><span>Practice for your next interview</span></div>
          </div>
        </div>
        <div className="auth-showcase-foot">A little progress every day adds up.</div>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <div className="auth-card-heading">
            <div className="auth-mobile-brand">
              <span className="auth-brand-mark"><Code2 size={19} /></span>
              <span>Code<span className="auth-brand-accent">xa</span> <span className="auth-brand-badge">AI</span></span>
            </div>
            <span className="auth-card-kicker">{isReset ? 'ACCOUNT RECOVERY' : 'WELCOME TO CODEXA'}</span>
            <h2>{isReset ? 'Reset your password' : isSignup ? 'Create your account' : 'Welcome back'}</h2>
            <p>
              {isReset
                ? 'We’ll email you a link to reset your password.'
                : isSignup
                  ? 'Start your next chapter in programming.'
                  : 'Sign in to pick up where you left off.'}
            </p>
          </div>

          {!isReset && (
            <>
              <button
                className="auth-google-button"
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
              >
                <GoogleMark />
                <span>Continue with Google</span>
              </button>
              <div className="auth-divider"><span>or continue with email</span></div>
            </>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <label className="auth-field">
                <span>Full name</span>
                <span className="auth-input-wrap">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                    required
                  />
                </span>
              </label>
            )}

            <label className="auth-field">
              <span>Email address</span>
              <span className="auth-input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </span>
            </label>

            {!isReset && (
              <label className="auth-field">
                <span>Password</span>
                <span className="auth-input-wrap">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    minLength={6}
                    required
                  />
                  <button
                    className="auth-visibility-button"
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
              </label>
            )}

            {isSignup && (
              <label className="auth-field">
                <span>Confirm password</span>
                <span className="auth-input-wrap">
                  <KeyRound size={17} aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm your password"
                    minLength={6}
                    required
                  />
                </span>
              </label>
            )}

            {!isReset && !isSignup && (
              <div className="auth-form-options">
                <span>Secure sign in</span>
                <button type="button" onClick={() => switchMode('reset')}>Forgot password?</button>
              </div>
            )}

            {error && <div className="auth-message is-error" role="alert">{error}</div>}
            {success && <div className="auth-message is-success" role="status">{success}</div>}

            <button className="auth-submit-button" type="submit" disabled={busy}>
              {busy ? <LoaderCircle className="auth-spinner" size={17} /> : <span>{isReset ? 'Send reset link' : isSignup ? 'Create account' : 'Sign in'}</span>}
              {!busy && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>

          <div className="auth-switch">
            {isReset ? (
              <button type="button" onClick={() => switchMode('login')}>Back to sign in</button>
            ) : (
              <>
                <span>{isSignup ? 'Already have an account?' : 'New to Codexa AI?'}</span>
                <button type="button" onClick={() => switchMode(isSignup ? 'login' : 'signup')}>
                  {isSignup ? 'Sign in' : 'Create account'}
                </button>
              </>
            )}
          </div>
          <p className="auth-terms">By continuing, you agree to use Codexa AI responsibly.</p>
        </div>
      </section>
    </main>
  )
}

export function AuthLoadingScreen() {
  return (
    <main className="auth-loading" role="status" aria-label="Checking your sign-in status">
      <span className="auth-loading-mark"><Code2 size={22} /></span>
      <LoaderCircle className="auth-spinner" size={20} />
      <p>Preparing your workspace…</p>
    </main>
  )
}

export default AuthScreen
