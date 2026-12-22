import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENT_SUGGESTIONS } from '../constants/departments';

export default function Expenses() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [services, setServices] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ service: '', amount: '', expenseDate: '', description: '', resourceRequest: '', department: user.department || 'Engineering' });
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [approvedRequests, setApprovedRequests] = useState([]);
  const load = () => api.get('/expenses', { params: { page, limit: 10, search: search || undefined, provider: provider || undefined, service: serviceFilter || undefined, startDate: startDate || undefined, endDate: endDate || undefined } }).then(r => { setItems(r.data.items); setPages(r.data.pages); });
  useEffect(() => { load(); }, [page, search, provider, serviceFilter, startDate, endDate]);
  useEffect(() => {
    api.get('/services', { params: { status: 'active' } }).then(r => setServices(r.data));
    api.get('/requests', { params: { status: 'Approved' } }).then(r => setApprovedRequests(r.data.items));
  }, []);
  const openAdd = () => { setEditing(null); setForm({ service: '', amount: '', expenseDate: '', description: '', resourceRequest: '', department: user.department || 'Engineering' }); setShow(true); };
  const openEdit = expense => {
    setEditing(expense._id);
    setForm({ service: expense.service?._id || '', amount: String(expense.amount), expenseDate: new Date(expense.expenseDate).toISOString().slice(0, 10), description: expense.description || '', resourceRequest: expense.resourceRequest?._id || '', department: expense.department || user.department || 'Engineering' });
    setShow(true);
  };
  const submit = async e => { e.preventDefault(); try { if (editing) await api.put(`/expenses/${editing}`, form); else await api.post('/expenses', form); setShow(false); setEditing(null); setMessage(editing ? 'Expense updated' : 'Expense added'); setForm({ service: '', amount: '', expenseDate: '', description: '', resourceRequest: '', department: user.department || 'Engineering' }); load(); } catch (err) { setMessage(err.response?.data?.message || 'Unable to save expense'); } };
  const remove = async id => { if (!window.confirm('Delete this expense?')) return; await api.delete(`/expenses/${id}`); setMessage('Expense deleted'); load(); };
  const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
  return <>
    <div className="page-heading"><div><h1>Expenses</h1><p>{user.role === 'Admin' ? 'Track cloud billing records across all departments' : `View expenses for ${user.department || 'Engineering'} only`}</p></div><div className="button-row">{user.role === 'Admin' && <Link className="secondary" to="/import">Import CSV</Link>}<button className="primary" onClick={openAdd}>+ Add expense</button></div></div>
    {message && <div className="alert">{message}</div>}
    <div className="expense-filters"><input placeholder="Search description..." value={search} onChange={e => setSearch(e.target.value)}/><select value={provider} onChange={e => setProvider(e.target.value)}><option value="">All providers</option><option>AWS</option><option>Azure</option><option>GCP</option></select><select value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}><option value="">All active services</option>{services.map(s => <option key={s._id} value={s._id}>{s.serviceName}</option>)}</select><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} aria-label="Start date"/><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} aria-label="End date"/></div>
    <div className="panel table-wrap"><table><thead><tr><th>Provider</th><th>Service</th><th>Department</th><th>Resource request</th><th>Amount</th><th>Date</th><th>Source</th><th>Created by</th><th>Action</th></tr></thead><tbody>{items.map(e => { const editable = user.role === 'Admin' || (e.source === 'Manual' && String(e.createdBy?._id) === String(user.id)); return <tr key={e._id}><td>{e.provider}</td><td>{e.service?.serviceName || '-'}</td><td>{e.department || 'Unassigned'}</td><td>{e.resourceRequest ? <span className="status active">Linked</span> : '—'}</td><td>{money(e.amount)}</td><td>{new Date(e.expenseDate).toLocaleDateString('en-IN')}</td><td><span className="status active">{e.source}</span></td><td>{e.createdBy?.name || '-'}</td><td>{editable && <button className="secondary" onClick={() => openEdit(e)}>Edit</button>}{user.role === 'Admin' && <> {' '}<button className="danger-link" onClick={() => remove(e._id)}>Delete</button></>}</td></tr>; })}</tbody></table>{!items.length && <div className="empty-state">No expenses found.</div>}</div>
    {pages > 1 && <div className="pagination"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button></div>}
    {show && <div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-heading"><h2>{editing ? 'Edit expense' : 'Add expense'}</h2><button type="button" onClick={() => setShow(false)}>×</button></div>
      <label>Approved resource request<select value={form.resourceRequest} onChange={event => { const request = approvedRequests.find(item => item._id === event.target.value); setForm({ ...form, resourceRequest: event.target.value, service: request?.service?._id || form.service, department: request?.department || form.department }); }}><option value="">No request link</option>{approvedRequests.map(request => <option key={request._id} value={request._id}>{request.provider} · {request.service?.serviceName} · {money(request.estimatedMonthlyCost)}/mo</option>)}</select></label>
      <label>Cloud service<select required value={form.service} onChange={e => setForm({ ...form, service: e.target.value })}><option value="">Select active service</option>{services.map(s => <option key={s._id} value={s._id}>{s.provider} - {s.serviceName}</option>)}</select></label>
      {user.role === 'Admin' ? <label>Department<input required maxLength="80" list="expense-department-options" value={form.department} disabled={Boolean(form.resourceRequest)} onChange={e => setForm({ ...form, department: e.target.value })}/><datalist id="expense-department-options">{DEPARTMENT_SUGGESTIONS.map(department => <option key={department} value={department}/>)}</datalist></label> : <label>Department<input value={form.department} disabled/></label>}
      <label>Actual expense (INR)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })}/></label><label>Expense date<input type="date" required value={form.expenseDate} onChange={e => setForm({ ...form, expenseDate: e.target.value })}/></label><label>Description<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label><div className="modal-actions"><button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button><button className="primary">Save expense</button></div></form></div>}
  </>;
}
