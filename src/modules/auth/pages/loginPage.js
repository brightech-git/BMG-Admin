import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Gem,
  Loader2,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  UserRound,
  WalletCards,
  X,
} from 'lucide-react';
import { loginUser } from '../api/authService';
import { useAuth } from '../../../context/auth/authContext';
import { AppearanceControls } from '../../../theme/ThemePicker';
import Logo from '../../../assets/logo/logo.jpg';
import './AdminLogin.css';

const FEATURES = [
  { icon: PackageCheck, title: 'Orders and tracking', text: 'Confirm, pack and ship every order.' },
  { icon: Gem, title: 'Products and combos', text: 'Keep the catalogue, prices and stock up to date.' },
  { icon: WalletCards, title: 'Savings schemes', text: 'Members, instalments and payments in one view.' },
];

const LoginPage = () => {
  const [form, setForm] = useState({ userName: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();
  const passwordInputRef = useRef(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  // Enter on the username moves to the password field.
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && event.target.name === 'userName') {
      event.preventDefault();
      passwordInputRef.current?.focus();
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const result = await loginUser(form);
      const userData = result.user;
      const path = result.path;

      if (result.user?.token) {
        login(userData, path);
        navigate('/admin');
      } else {
        setError('Access denied. This sign-in is for BMG staff only. Contact your administrator for admin access.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid username or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(''), 6000);
    return () => clearTimeout(timer);
  }, [error]);

  return (
    <div className="al-page">
      <span className="al-page-glow" aria-hidden="true" />

      <div className="al-shell">
        {/* Brand panel */}
        <aside className="al-brand" aria-label="BMG Jewellers admin">
          <img src={Logo} alt="" className="al-brand-watermark" aria-hidden="true" />
          <span className="al-brand-glow" aria-hidden="true" />

          <div className="al-brand-top">
            <span className="al-logo-tile">
              <img src={Logo} alt="" />
            </span>
            <div>
              <p className="al-brand-name">BMG Jewellers</p>
              <p className="al-brand-sub">Admin console</p>
            </div>
          </div>

          <div className="al-brand-body">
            <p className="al-eyebrow al-eyebrow-light">Back office</p>
            <h2 className="al-brand-title">Run the whole store from one calm workspace.</h2>

            <ul className="al-features">
              {FEATURES.map(({ icon: FeatureIcon, title, text }) => (
                <li key={title} className="al-feature">
                  <span className="al-feature-icon">
                    <FeatureIcon size={18} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span>
                    <span className="al-feature-title">{title}</span>
                    <span className="al-feature-text">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="al-brand-foot">© {new Date().getFullYear()} BMG Jewellers Pvt Ltd</p>
        </aside>

        {/* Sign-in form */}
        <main className="al-main">
          <div className="al-topbar">
            <div className="al-mobile-brand">
              <span className="al-logo-tile al-logo-tile-sm">
                <img src={Logo} alt="" />
              </span>
              <span className="al-mobile-name">BMG Admin</span>
            </div>
            <AppearanceControls compact />
          </div>

          <div className="al-form-wrap">
            <header className="al-form-head">
              <p className="al-eyebrow">Staff sign in</p>
              <h1 className="al-title">Welcome back</h1>
              <p className="al-subtitle">Sign in with your admin username or email.</p>
            </header>

            {error && (
              <div className="al-alert" role="alert">
                <AlertCircle size={18} strokeWidth={2} aria-hidden="true" className="al-alert-icon" />
                <div className="al-alert-body">
                  <p className="al-alert-title">Couldn&apos;t sign you in</p>
                  <p className="al-alert-text">{error}</p>
                </div>
                <button type="button" className="al-alert-close" onClick={() => setError('')} aria-label="Dismiss">
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            )}

            <form className="al-form" onSubmit={handleLogin}>
              <div className="al-field">
                <label htmlFor="userName" className="al-label">
                  Username or email
                </label>
                <div className="al-input-wrap">
                  <UserRound size={18} strokeWidth={1.75} className="al-input-icon" aria-hidden="true" />
                  <input
                    id="userName"
                    name="userName"
                    type="text"
                    className="al-input"
                    placeholder="e.g. admin@bmgjewellers.com"
                    autoComplete="username"
                    value={form.userName}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="al-field">
                <label htmlFor="password" className="al-label">
                  Password
                </label>
                <div className="al-input-wrap">
                  <LockKeyhole size={18} strokeWidth={1.75} className="al-input-icon" aria-hidden="true" />
                  <input
                    id="password"
                    ref={passwordInputRef}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="al-input al-input-pass"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                  <button
                    type="button"
                    className="al-eye"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" className="al-submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="al-spin" aria-hidden="true" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={18} className="al-submit-arrow" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="al-help">
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Access is limited to BMG staff. Need help? Contact your system administrator.</span>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
