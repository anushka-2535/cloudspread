import { useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user.name);
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [message, setMessage] = useState('');
  const submit = async e => { e.preventDefault(); try { await api.put('/auth/profile', { name, ...(password ? { password, currentPassword } : {}) }); setPassword(''); setCurrentPassword(''); setMessage('Profile updated'); } catch (err) { setMessage(err.response?.data?.message || 'Unable to update profile'); } };
  return <><div className="page-heading"><div><h1>Profile & Settings</h1><p>Manage your account and security</p></div></div>{message && <div className="alert">{message}</div>}
    <form className="panel settings-form" onSubmit={submit}><h3>Personal information</h3><label>Name<input value={name} onChange={e => setName(e.target.value)} required/></label><label>Email<input value={user.email} disabled/></label><label>Role<input value={user.role === 'Developer' ? 'Employee' : user.role} disabled/></label><label>Department<input value={user.department || 'Engineering'} disabled/></label><label>Organization<input value="CloudSpend" disabled/></label><label>Current password<input type="password" placeholder="Required only when changing password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)}/></label><label>New password<input type="password" minLength="8" placeholder="Leave blank to keep current password" value={password} onChange={e => setPassword(e.target.value)}/></label><div className="modal-actions"><button type="button" className="danger" onClick={logout}>Logout</button><button className="primary">Save changes</button></div></form>
  </>;
}
