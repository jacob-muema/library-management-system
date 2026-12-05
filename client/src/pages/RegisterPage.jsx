import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import { ReadingListContext } from '../context/ReadingListContext.jsx';
import { getApiBaseUrl } from '../utils/bookVisuals.js';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ name: false, email: false, password: false });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const auth = useContext(AuthContext);
  const readingList = useContext(ReadingListContext);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  useEffect(() => {
    document.title = 'Register | Public Library';
  }, []);

  const nameInvalid = touched.name && !name.trim();
  const emailInvalid = touched.email && !email.trim();
  const passwordInvalid = touched.password && password.length < 6;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched({ name: true, email: true, password: true });
    setError('');

    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Please complete all fields (password must be at least 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(' ')
          : data.message || `Registration failed (HTTP ${response.status}).`;
        throw new Error(message);
      }

      const token = data.access_token || data.token;
      if (!token) {
        throw new Error('Registration response did not include an access token.');
      }

      const userData = data.user ?? { name: name.trim(), email: email.trim() };
      if (auth?.loginSession) {
        auth.loginSession(token, userData);
      } else {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
      }

      readingList?.mergeAccountList?.(userData);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create your account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-container" aria-labelledby="register-heading">
      <div className="auth-card">
        <div className="auth-card__header">
          <h1 id="register-heading" className="auth-card__title">
            Create a patron account
          </h1>
          <p className="auth-card__subtitle">
            Register to borrow books and book study spaces online.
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
            <label htmlFor="register-name" className="control-label">
              Full name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              className="text-input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
              autoComplete="name"
              required
              aria-invalid={nameInvalid ? 'true' : 'false'}
              aria-describedby={nameInvalid ? 'register-name-error' : undefined}
              placeholder="Bob Patron"
            />
            {nameInvalid && (
              <p id="register-name-error" className="field-error">
                Full name is required.
              </p>
            )}
          </div>

          <div className="control-group">
            <label htmlFor="register-email" className="control-label">
              Email address
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              className="text-input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              autoComplete="email"
              required
              aria-invalid={emailInvalid ? 'true' : 'false'}
              aria-describedby={emailInvalid ? 'register-email-error' : undefined}
              placeholder="patron@library.dev"
            />
            {emailInvalid && (
              <p id="register-email-error" className="field-error">
                Email address is required.
              </p>
            )}
          </div>

          <div className="control-group">
            <label htmlFor="register-password" className="control-label">
              Password
            </label>
            <p id="register-password-hint" className="field-hint">
              Must be at least 6 characters.
            </p>
            <input
              id="register-password"
              name="password"
              type="password"
              className="text-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              autoComplete="new-password"
              minLength={6}
              required
              aria-invalid={passwordInvalid ? 'true' : 'false'}
              aria-describedby={
                passwordInvalid
                  ? 'register-password-hint register-password-error'
                  : 'register-password-hint'
              }
            />
            {passwordInvalid && (
              <p id="register-password-error" className="field-error">
                Password must be at least 6 characters.
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-card__footer">
          Already registered? <Link to="/login">Log in here</Link>.
        </p>
      </div>
    </section>
  );
}
