import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Alerts() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('All');
  useEffect(() => { api.get('/alerts').then(r => setAlerts(r.data)); }, []);
  const money = v => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v || 0);
  const update = async (alert, changes) => { await api.put(`/alerts/${alert._id}`, changes); const { data } = await api.get('/alerts'); setAlerts(data); };
  const visible = alerts.filter(a => filter === 'All' || a.status === filter);
  return <><div className="page-heading"><div><h1>Budget Alerts</h1><p>Threshold status for monthly budgets</p></div></div>
    <div className="toolbar"><select value={filter} onChange={e => setFilter(e.target.value)}><option>All</option><option>Active</option><option>Resolved</option></select></div>
    <div className="panel table-wrap"><table><thead><tr><th>Period</th><th>Severity</th><th>Status</th><th>Spending</th><th>Utilization</th><th>Message</th>{user.role === 'Admin' && <th>Action</th>}</tr></thead><tbody>{visible.map(a => <tr key={a._id}><td>{a.month}/{a.year}</td><td><span className={`alert-icon ${a.level.toLowerCase()}`}>{a.level}</span></td><td><span className={`status ${a.status === 'Active' ? 'warning' : 'active'}`}>{a.status}</span></td><td>{money(a.spending)} / {money(a.budgetAmount)}</td><td>{a.utilization.toFixed(1)}%</td><td>{a.message}</td>{user.role === 'Admin' && <td><button className="secondary" onClick={() => update(a, { status: a.status === 'Active' ? 'Resolved' : 'Active' })}>{a.status === 'Active' ? 'Resolve' : 'Reactivate'}</button>{' '}<button className="secondary" onClick={() => update(a, { acknowledged: !a.acknowledged })}>{a.acknowledged ? 'Unacknowledge' : 'Acknowledge'}</button></td>}</tr>)}</tbody></table></div>
    {!visible.length && <div className="panel empty-state">No budget alerts match this view.</div>}
  </>;
}
