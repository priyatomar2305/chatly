import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const endpoint = isSignup ? '/auth/signup' : '/auth/login';
      const response = await api.post(endpoint, form);
      setUser(response.data.user); navigate('/chat', { replace: true });
    } catch (err) { setError(err.response?.data?.message || 'Could not connect to the server.'); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-brand"><span className="brand-mark"><MessageCircle size={22}/></span><span>Chatly</span></div>
    <section className="auth-card"><div className="auth-icon"><MessageCircle size={25}/></div><h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1><p>{isSignup ? 'Connect and chat with people in real time.' : 'Sign in to continue your conversations.'}</p>
      <form onSubmit={submit}>{isSignup && <label>Username<input name="username" value={form.username} onChange={update} minLength="2" maxLength="30" required placeholder="Your name" /></label>}
        <label>Email address<input name="email" type="email" value={form.email} onChange={update} required placeholder="you@example.com" /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={update} minLength="6" required placeholder="At least 6 characters" /></label>
        {error && <div className="form-error">{error}</div>}<button className="primary-button" disabled={busy}>{busy ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}</button>
      </form><div className="auth-switch">{isSignup ? 'Already have an account?' : 'New to Chatly?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create account'}</Link></div>
    </section><div className="auth-foot">Simple conversations. Real-time connection.</div></main>;
}
