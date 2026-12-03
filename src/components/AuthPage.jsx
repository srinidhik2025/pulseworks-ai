
import { useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const AUTH_URL = `${API_URL}/auth`;

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const endpoint =
        mode === 'login' ? '/login' : '/register';

      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, password };

      const response = await fetch(`${AUTH_URL}${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Authentication failed');
      }

      if (mode === 'register') {
        setMode('login');
        setPassword('');
        setMessage('Registration successful! Please log in.');
      } else {
        await onLogin();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <div style={styles.logo}>PW</div>

        <h1 style={styles.heading}>PulseWorks AI</h1>

        <p style={styles.subtitle}>
          {mode === 'login'
            ? 'Welcome back! Sign in to your workspace.'
            : 'Create your workspace account.'}
        </p>

        <div style={styles.tabs}>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setMessage('');
            }}
            style={{
              ...styles.tab,
              ...(mode === 'login' ? styles.activeTab : {})
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setMessage('');
            }}
            style={{
              ...styles.tab,
              ...(mode === 'register' ? styles.activeTab : {})
            }}
          >
            Register
          </button>
        </div>

        {mode === 'register' && (
          <label style={styles.label}>
            Full name
            <input
              style={styles.input}
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              minLength={2}
              maxLength={50}
              required
              placeholder="Enter your name"
            />
          </label>
        )}

        <label style={styles.label}>
          Email address
          <input
            style={styles.input}
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="Enter your email"
          />
        </label>

        <label style={styles.label}>
          Password
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={8}
            maxLength={72}
            required
            placeholder="Enter your password"
          />
        </label>

        {error && (
          <p style={styles.error} role="alert">{error}</p>
        )}

        {message && (
          <p style={styles.success} role="status">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={styles.submit}
        >
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
        </button>

        <p style={styles.footer}>
          Secure enterprise workspace
        </p>
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    background: '#f4f5fb',
    fontFamily: 'Arial, sans-serif'
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    padding: '36px',
    background: '#ffffff',
    borderRadius: '18px',
    boxShadow: '0 12px 40px rgba(30, 35, 70, 0.10)'
  },
  logo: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    background: '#6558d3',
    color: '#ffffff',
    display: 'grid',
    placeItems: 'center',
    fontWeight: 'bold',
    fontSize: '18px',
    marginBottom: '18px'
  },
  heading: {
    margin: '0 0 8px',
    color: '#20213a',
    fontSize: '26px'
  },
  subtitle: {
    color: '#77798c',
    marginBottom: '24px',
    fontSize: '14px'
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '22px'
  },
  tab: {
    flex: 1,
    padding: '11px',
    border: '1px solid #e4e4ed',
    borderRadius: '9px',
    background: '#ffffff',
    cursor: 'pointer'
  },
  activeTab: {
    background: '#6558d3',
    color: '#ffffff',
    borderColor: '#6558d3'
  },
  label: {
    display: 'block',
    marginBottom: '16px',
    color: '#36364a',
    fontSize: '14px',
    fontWeight: '600'
  },
  input: {
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    padding: '13px',
    marginTop: '8px',
    border: '1px solid #dedee8',
    borderRadius: '9px',
    outlineColor: '#6558d3',
    fontSize: '14px'
  },
  submit: {
    width: '100%',
    padding: '14px',
    marginTop: '8px',
    border: 'none',
    borderRadius: '9px',
    background: '#6558d3',
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: '15px',
    cursor: 'pointer'
  },
  error: {
    color: '#c62828',
    fontSize: '13px'
  },
  success: {
    color: '#21834a',
    fontSize: '13px'
  },
  footer: {
    marginTop: '22px',
    textAlign: 'center',
    color: '#9292a1',
    fontSize: '12px'
  }
};
