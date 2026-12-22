import { useEffect, useState } from 'react';
import api from '../api/client';

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [form, setForm] = useState({ month: new Date().getUTCMonth() + 1, year: new Date().getUTCFullYear(), amount: '' });
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const load = () => api.get('/budgets').then(r => setBudgets(r.data));
  useEffect(() => { load(); }, []);
  const submit = async e => { e.preventDefault(); try { if (editing) await api.put(`/budgets/${editing}`, { amount: form.amount }); else await api.post('/budgets', form); setMessage('Budget saved'); setEditing(null); setForm({ ...form, amount: '' }); load(); } catch (err) { setMessage(err.response?.data?.message || 'Unable to save budget'); } };
  const editBudget = b => { setEditing(b._id); setForm({ month: b.month, year: b.year, amount: String(b.amount) }); };
  const money = v => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v || 0);
  const utilizationLevel = value => value >= 100 ? 'Exceeded' : value >= 90 ? 'Critical' : value >= 75 ? 'Warning' : 'On track';
  return <>
    <div className="page-heading"><div><h1>Budgets</h1><p>Create and update monthly budgets</p></div></div>{message && <div className="alert">{message}</div>}
    <form className="panel budget-form" onSubmit={submit}><label>Month<select value={form.month} onChange={e => setForm({ ...form, month: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label><label>Year<input type="number" min="2000" value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })}/></label><label>Monthly budget (INR)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })}/></label><button className="primary">Save budget</button></form>
    <div className="panel table-wrap"><table><thead><tr><th>Period</th><th>Budget</th><th>Spent</th><th>Remaining</th><th>Utilization</th><th>Action</th></tr></thead><tbody>{budgets.map(b => { const utilization = Math.max(0, b.utilization || 0); const level = utilizationLevel(utilization); return <tr key={b._id}><td>{b.month}/{b.year}</td><td>{money(b.amount)}</td><td>{money(b.spending)}</td><td className={b.remaining < 0 ? 'over-budget' : ''}>{money(b.remaining)}</td><td><div className={`utilization-detail ${level.toLowerCase().replace(' ', '-')}`}><div className="utilization"><span style={{ width: `${Math.min(utilization, 100)}%` }}/><b>{utilization.toFixed(1)}%</b></div><small>{level} · {money(b.spending)} of {money(b.amount)}</small></div></td><td><button className="secondary" onClick={() => editBudget(b)}>Edit</button></td></tr>; })}</tbody></table>{!budgets.length && <div className="empty-state">No budgets created.</div>}</div>
  </>;
}
