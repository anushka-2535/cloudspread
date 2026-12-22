import { useState } from 'react';
import { Eye, EyeOff, House } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const submit = async event => {
    event.preventDefault(); setLoading(true); setError('');
    try { await login(email, password); navigate('/dashboard'); }
    catch (err) { setError(err.response?.data?.message || 'Unable to sign in'); }
    finally { setLoading(false); }
  };
  return <div className="login-page"><form className="login-card" onSubmit={submit}>
    <div className="login-card-top"><div className="login-brand"><div className="brand-mark">C</div><span>CloudSpend</span></div><Link className="login-home" to="/"><House size={15}/>Home</Link></div>
    <h1>Welcome back</h1><p>Sign in to manage cloud costs</p>
    {error && <div className="alert error">{error}</div>}
    <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="name@company.com"/></label>
    <label>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="Enter your password"/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
    <button className="primary full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
    {import.meta.env.DEV && <section className="demo-credentials">
      <h2>Local demo accounts</h2>
      <div><strong>Admin</strong><span>Login ID: admin@cloudspend.local</span></div>
      <div><strong>Employee</strong><span>Login ID: developer@cloudspend.local</span></div>
      <small>Local demo accounts only. Ask your Admin for the password.</small>
    </section>}
  </form></div>;
}
