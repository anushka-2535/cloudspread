import { useEffect, useState } from 'react';
import api from '../api/client';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';

const colors = ['#4f46e5', '#8b5cf6', '#06b6d4'];
export default function Reports() {
  const [year, setYear] = useState(new Date().getUTCFullYear());
  const [data, setData] = useState(null);
  const [month, setMonth] = useState('');
  const [provider, setProvider] = useState('');
  const [service, setService] = useState('');
  const [services, setServices] = useState([]);
  useEffect(() => { api.get('/services').then(r => setServices(r.data)); }, []);
  useEffect(() => { api.get('/reports', { params: { year, month: month || undefined, provider: provider || undefined, service: service || undefined } }).then(r => setData(r.data)); }, [year, month, provider, service]);
  const money = v => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v || 0);
  const exportCsv = () => {
    if (!data) return;
    const header = 'provider,serviceName,amount,expenseDate,description,source';
    const rows = data.expenses.map(e => [e.provider, e.service?.serviceName || '', e.amount, new Date(e.expenseDate).toISOString().slice(0, 10), e.description || '', e.source].map(v => `"${String(v).replaceAll('"', '""')}"`).join(','));
    const url = URL.createObjectURL(new Blob([[header, ...rows].join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `cloudspend-report-${year}.csv`; a.click(); URL.revokeObjectURL(url);
  };
  if (!data) return <div className="loading">Loading reports...</div>;
  return <>
    <div className="page-heading"><div><h1>Reports & Analytics</h1><p>Spending and budget insights</p></div><div className="button-row"><select value={month} onChange={e => setMonth(e.target.value)}><option value="">All months</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select><select value={provider} onChange={e => setProvider(e.target.value)}><option value="">All providers</option><option>AWS</option><option>Azure</option><option>GCP</option></select><select value={service} onChange={e => setService(e.target.value)}><option value="">All services</option>{services.map(s => <option key={s._id} value={s._id}>{s.serviceName}</option>)}</select><select value={year} onChange={e => setYear(Number(e.target.value))}>{[2024, 2025, 2026, 2027].map(y => <option key={y}>{y}</option>)}</select><button className="primary" onClick={exportCsv}>Export CSV</button></div></div>
    <div className="chart-grid"><div className="panel"><h3>Monthly spending</h3><div className="chart"><ResponsiveContainer><BarChart data={data.monthly.map(r => ({ name: r.month, amount: r.amount }))}><XAxis dataKey="name"/><YAxis/><Tooltip formatter={v => money(v)}/><Bar dataKey="amount" fill="#6366f1" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></div><div className="panel"><h3>Provider-wise spending</h3><div className="chart"><ResponsiveContainer><PieChart><Pie data={data.provider} dataKey="amount" nameKey="name" innerRadius={55} outerRadius={85}>{data.provider.map((_, i) => <Cell key={i} fill={colors[i % colors.length]}/>)}</Pie><Tooltip formatter={v => money(v)}/></PieChart></ResponsiveContainer></div></div></div>
    <div className="panel table-wrap"><table><thead><tr><th>Provider</th><th>Service</th><th>Amount</th><th>Date</th><th>Source</th></tr></thead><tbody>{data.expenses.map(e => <tr key={e._id}><td>{e.provider}</td><td>{e.service?.serviceName || '-'}</td><td>{money(e.amount)}</td><td>{new Date(e.expenseDate).toLocaleDateString('en-IN')}</td><td>{e.source}</td></tr>)}</tbody></table>{!data.expenses.length && <div className="empty-state">No report records for this year.</div>}</div>
    <div className="panel table-wrap"><h3>Budget utilization</h3><table><thead><tr><th>Period</th><th>Budget</th></tr></thead><tbody>{data.budgets.map(b => <tr key={b._id}><td>{b.month}/{b.year}</td><td>{money(b.amount)}</td></tr>)}</tbody></table>{!data.budgets.length && <div className="empty-state">No budgets for this year.</div>}</div>
  </>;
}
