import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Services() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('');
  const [form, setForm] = useState({ provider: 'AWS', serviceName: '', description: '' });
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const load = () => api.get('/services', { params: { search, provider } }).then(r => setItems(r.data));
  useEffect(() => { load(); }, [search, provider]);
  const openAdd = () => { setEditing(null); setForm({ provider: 'AWS', serviceName: '', description: '' }); setShow(true); };
  const openEdit = item => { setEditing(item); setForm({ provider: item.provider, serviceName: item.serviceName, description: item.description || '' }); setShow(true); };
  const submit = async e => { e.preventDefault(); try { if (editing) await api.put(`/services/${editing._id}`, form); else await api.post('/services', form); setShow(false); setEditing(null); setForm({ provider: 'AWS', serviceName: '', description: '' }); setMessage(editing ? 'Cloud service updated' : 'Cloud service added'); load(); } catch (err) { setMessage(err.response?.data?.message || 'Unable to save service'); } };
  const toggle = async item => { await api.put(`/services/${item._id}`, { status: item.status === 'active' ? 'inactive' : 'active' }); load(); };
  return <>
    <div className="page-heading"><div><h1>Cloud Services</h1><p>Manage providers and active services</p></div>{user.role === 'Admin' && <button className="primary" onClick={openAdd}>+ Add service</button>}</div>
    {message && <div className="alert">{message}</div>}
    <div className="toolbar"><input placeholder="Search services..." value={search} onChange={e => setSearch(e.target.value)} /><select value={provider} onChange={e => setProvider(e.target.value)}><option value="">All providers</option><option>AWS</option><option>Azure</option><option>GCP</option></select></div>
    <div className="panel table-wrap"><table><thead><tr><th>Provider</th><th>Service</th><th>Description</th><th>Status</th>{user.role === 'Admin' && <th>Action</th>}</tr></thead><tbody>{items.map(item => <tr key={item._id}><td><span className={`provider ${item.provider}`}>{item.provider}</span></td><td>{item.serviceName}</td><td>{item.description || '-'}</td><td><span className={`status ${item.status}`}>{item.status}</span></td>{user.role === 'Admin' && <td><button className="secondary" onClick={() => openEdit(item)}>Edit</button>{' '}<button className="secondary" onClick={() => toggle(item)}>{item.status === 'active' ? 'Deactivate' : 'Activate'}</button></td>}</tr>)}</tbody></table>{!items.length && <div className="empty-state">No cloud services found.</div>}</div>
    {show && <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-heading"><h2>{editing ? 'Edit cloud service' : 'Add cloud service'}</h2><button type="button" onClick={() => setShow(false)}>×</button></div><label>Provider<select value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}><option>AWS</option><option>Azure</option><option>GCP</option></select></label><label>Service name<input required value={form.serviceName} onChange={e => setForm({ ...form, serviceName: e.target.value })}/></label><label>Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button><button className="primary">Save service</button></div></form></div>}
  </>;
}
