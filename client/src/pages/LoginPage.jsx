import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { ReadingListContext } from '../context/ReadingListContext.jsx';
import { getApiBaseUrl } from '../utils/bookVisuals.js';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const auth = useContext(AuthContext);
  const readingList = useContext(ReadingListContext);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  useEffect(() => {
    document.title = 'Log In | Public Library';
  }, []);

  const emailInvalid = touched.email && !email.trim();
  const passwordInvalid = touched.password && !password;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched({ email: true, password: true });
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(' ')
          : data.message || `Sign in failed (HTTP ${response.status}).`;
        throw new Error(message);
      }

      const token = data.access_token || data.token;
      if (!token) {
        throw new Error('Authentication response did not include an access token.');
      }

      if (auth?.loginSession) {
        auth.loginSession(token, data.user ?? { email: email.trim() });
      } else {
        localStorage.setItem('token', token);
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      }

      readingList?.mergeAccountList?.(data.user ?? { email: email.trim() });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-container" aria-labelledby="login-heading">
      <div className="auth-card">
        <div className="auth-card__header">
          <h1 id="login-heading" className="auth-card__title">
            Log in to your account
          </h1>
          <p className="auth-card__subtitle">
            Sign in to submit borrow requests and reserve library study spaces.
          </p>
        </div>

        {error && (
          <div className="form-alert" role="alert">
            <span aria-hidden="true">!</span>
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="control-group">
            <label htmlFor="login-email" className="control-label">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              className="text-input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              autoComplete="email"
              required
              aria-invalid={emailInvalid ? 'true' : 'false'}
              aria-describedby={emailInvalid ? 'login-email-error' : undefined}
              placeholder="patron@library.dev"
            />
            {emailInvalid && (
              <p id="login-email-error" className="field-error">
                Email address is required.
              </p>
            )}
          </div>

          <div className="control-group">
            <label htmlFor="login-password" className="control-label">
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              className="text-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              autoComplete="current-password"
              required
              aria-invalid={passwordInvalid ? 'true' : 'false'}
              aria-describedby={passwordInvalid ? 'login-password-error' : undefined}
            />
            {passwordInvalid && (
              <p id="login-password-error" className="field-error">
                Password is required.
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-card__footer">
          New to the library? <Link to="/register">Create a patron account</Link>.
        </p>
      </div>
    </section>
  );
}
