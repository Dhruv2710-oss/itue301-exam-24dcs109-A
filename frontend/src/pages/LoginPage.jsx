import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

export default function LoginPage() {
  const { token, customer, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (token && customer) {
    return <Navigate to="/my-parcels" replace />;
  }

  const validateForm = () => {
    const nextErrors = {};

    if (mode === 'register' && !fullName.trim()) {
      nextErrors.fullName = 'Full name is required to register.';
    }

    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleModeChange = (nextMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setErrors({});
    setApiError('');
    setSuccessMessage('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setApiError('');
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        await register({
          name: fullName.trim(),
          email: email.trim(),
          password,
          phone,
        });
        setMode('login');
        setPassword('');
        setFullName('');
        setPhone('');
        setErrors({});
        setSuccessMessage('Account created successfully. Please sign in with your credentials.');
      } else {
        await login(email.trim(), password);
        navigate('/my-parcels');
      }
    } catch (error) {
      setApiError(error.message || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-hero" aria-label="SwiftParcel overview">
        <div className="login-hero-brand">
          <span className="login-hero-logo" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </span>
          <span className="login-hero-name">SwiftParcel</span>
        </div>

        <div className="login-hero-content">
          <span className="login-hero-pill">Courier Booking &amp; Live Tracking</span>
          <h1 className="login-hero-heading">Fast, transparent parcel delivery across every hub.</h1>
          <p className="login-hero-copy">
            Book standard or express shipments in seconds, calculate transparent shipping charges
            instantly, and track every milestone from pickup hub to doorstep.
          </p>

          <div className="login-illustration-card">
            <svg
              className="login-illustration-svg"
              viewBox="0 0 460 190"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="SwiftParcel route and delivery illustration"
            >
              <rect x="8" y="14" width="444" height="162" rx="14" fill="rgba(255,255,255,0.08)" />
              <path
                d="M58 118 C 135 55, 225 148, 305 84 S 385 65, 405 104"
                stroke="#93C5FD"
                strokeWidth="3"
                strokeDasharray="7 7"
                strokeLinecap="round"
              />
              <circle cx="58" cy="118" r="10" fill="#FFFFFF" />
              <circle cx="58" cy="118" r="4" fill="#2563EB" />
              <circle cx="228" cy="108" r="10" fill="#FDBA74" />
              <circle cx="228" cy="108" r="4" fill="#C2410C" />
              <circle cx="405" cy="104" r="10" fill="#6EE7B7" />
              <circle cx="405" cy="104" r="4" fill="#047857" />

              <rect x="34" y="135" width="90" height="24" rx="12" fill="rgba(255,255,255,0.16)" />
              <text x="79" y="151" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
                Origin Hub
              </text>

              <rect x="180" y="130" width="96" height="24" rx="12" fill="rgba(255,255,255,0.16)" />
              <text x="228" y="146" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
                In Transit
              </text>

              <rect x="355" y="128" width="90" height="24" rx="12" fill="rgba(255,255,255,0.16)" />
              <text x="400" y="144" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
                Delivered
              </text>

              <g transform="translate(198, 34)">
                <rect width="60" height="42" rx="8" fill="#FFFFFF" />
                <path d="M12 20h24v12H12z" fill="#2563EB" opacity="0.18" />
                <path d="M15 24h14M15 29h20" stroke="#1E40AF" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="45" cy="17" r="5" fill="#2563EB" />
              </g>
            </svg>
          </div>
        </div>

        <div className="login-hero-stats">
          <div>
            <span className="login-stat-value">40+</span>
            <span className="login-stat-label">Active Courier Hubs</span>
          </div>
          <div>
            <span className="login-stat-value">99.2%</span>
            <span className="login-stat-label">On-Time Dispatch</span>
          </div>
          <div>
            <span className="login-stat-value">24/7</span>
            <span className="login-stat-label">Shipment Visibility</span>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-card-header">
            <h2 className="login-card-title">
              {mode === 'login' ? 'Sign in to SwiftParcel' : 'Create your account'}
            </h2>
            <p className="login-card-subtitle">
              {mode === 'login'
                ? 'Access your courier booking and tracking workspace.'
                : 'Register as a customer to book and track parcel deliveries.'}
            </p>
          </div>

          <div className="login-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`login-mode-tab ${mode === 'login' ? 'active' : ''}`}
              disabled={isSubmitting}
              onClick={() => handleModeChange('login')}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`login-mode-tab ${mode === 'register' ? 'active' : ''}`}
              disabled={isSubmitting}
              onClick={() => handleModeChange('register')}
            >
              Register
            </button>
          </div>

          {apiError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {apiError}
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success" role="status" style={{ marginBottom: '1rem' }}>
              {successMessage}
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="fullName">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  className="form-control"
                  placeholder="e.g., Aarav Sharma"
                  value={fullName}
                  disabled={isSubmitting}
                  onChange={(e) => setFullName(e.target.value)}
                />
                {errors.fullName && <span className="form-error">{errors.fullName}</span>}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                disabled={isSubmitting}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="phone">
                  Phone Number (Optional)
                </label>
                <input
                  id="phone"
                  type="tel"
                  className="form-control"
                  placeholder="e.g., 9876543210"
                  value={phone}
                  disabled={isSubmitting}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="form-control"
                placeholder="Minimum 6 characters"
                value={password}
                disabled={isSubmitting}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary login-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Signing in…'
                  : 'Creating account…'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <p className="login-helper-note">
            {mode === 'login' ? (
              <>
                New to SwiftParcel?{' '}
                <button
                  type="button"
                  className="login-switch-btn"
                  disabled={isSubmitting}
                  onClick={() => handleModeChange('register')}
                >
                  Register an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  className="login-switch-btn"
                  disabled={isSubmitting}
                  onClick={() => handleModeChange('login')}
                >
                  Back to Login
                </button>
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
