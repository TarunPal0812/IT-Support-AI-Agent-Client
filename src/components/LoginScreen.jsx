import React, { useState } from 'react';
import { SparklesIcon, ShieldIcon, EyeIcon, EyeOffIcon } from './Icons';
import { loginApi } from '../api';

export default function LoginScreen({ onLogin }) {
  const [password, setPassword] = useState('user1234');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performLogin = async (pw) => {
    const targetPw = (pw || password).trim();
    if (!targetPw) return;
    setLoading(true);
    setError('');
    try {
      const data = await loginApi(targetPw);
      onLogin(data.token, data.role);
    } catch (err) {
      setError(err.message || 'Cannot reach the server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin();
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">
            <SparklesIcon className="w-6 h-6" />
          </div>
          <h1 className="login-title">IT Support Copilot</h1>
          <p className="login-subtitle">Enterprise Agentic RAG — sign in to continue</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-input-wrap">
            <div className="login-input-label">
              <ShieldIcon className="w-3.5 h-3.5" />
              <span>Password</span>
            </div>
            <div className="login-input-row">
              <input
                type={showPw ? 'text' : 'password'}
                className="login-input"
                placeholder="Enter password (e.g. user1234)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setShowPw(!showPw)}
                tabIndex={-1}
              >
                {showPw ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="login-preset-btn"
              onClick={() => { setPassword('user1234'); performLogin('user1234'); }}
              disabled={loading}
            >
              Sign In as User
            </button>
            <button
              type="button"
              className="login-preset-btn admin"
              onClick={() => { setPassword('admin'); performLogin('admin'); }}
              disabled={loading}
            >
              Sign In as Admin
            </button>
          </div>

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          <button type="submit" className="login-submit-btn" disabled={loading || !password.trim()}>
            {loading ? (
              <span className="login-loading">
                <span className="dots-loader">
                  <span /><span /><span />
                </span>
                Authenticating…
              </span>
            ) : (
              'Sign In with Entered Password'
            )}
          </button>
        </form>

        <p className="login-hint">
          User passwords: <code>user</code> or <code>user1234</code> &bull; Admin passwords: <code>admin</code> or <code>admin-secret-key-change-me</code>
        </p>
      </div>
    </div>
  );
}
