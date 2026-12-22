import { useEffect, useState } from 'react';
import { Activity, ArrowDownRight, CircleDollarSign, Gauge, Wallet, ClipboardList, Server, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';

const colors = ['#5267e8', '#8e65df', '#18a7a0', '#eea646', '#e87979'];
const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(value || 0);
const compactMoney = value => new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1
}).format(value || 0);

function ChartPanel({ title, subtitle, children, className = '' }) {
  return <section className={`panel chart-panel ${className}`}>
    <div className="chart-panel-heading"><div><h3>{title}</h3><p>{subtitle}</p></div></div>
    <div className="chart">{children}</div>
  </section>;
}

function EmployeeDashboard({ data, user, month, year }) {
  const employee = data.roleDashboard || {};
  const requests = employee.myRequests || [];
  const approved = employee.myApprovedResources || [];
  const expenses = employee.departmentExpenseHistory || [];
  const monthName = new Date(year, month - 1).toLocaleString('en-IN', { month: 'long' });
  const spent = employee.departmentMonthlyExpenseTotal || 0;
  return <div className="dashboard-page employee-dashboard">
    <div className="dashboard-intro">
      <div><div className="eyebrow"><Activity size={14}/> EMPLOYEE WORKSPACE</div><h1>Welcome, {user.name.split(' ')[0]}</h1><p>{user.department || 'Engineering'} · Your cloud requests, approvals, and expenses.</p></div>
      <Link to="/requests" className="primary employee-request-cta"><ClipboardList size={16}/> New resource request</Link>
    </div>
    <div className="stat-grid dashboard-stats employee-stats">
      <article className="stat-card dashboard-stat"><div className="stat-icon indigo"><ClipboardList size={19}/></div><span>My resource requests</span><strong>{employee.myRequestCount || 0}</strong><small>{employee.myPendingRequestCount || 0} awaiting admin review</small></article>
      <article className="stat-card dashboard-stat"><div className="stat-icon teal"><Server size={19}/></div><span>My approved resources</span><strong>{approved.length}</strong><small>Approved for your department</small></article>
      <article className="stat-card dashboard-stat"><div className="stat-icon violet"><Wallet size={19}/></div><span>Estimated monthly cost</span><strong>{money(employee.estimatedMonthlyCost)}</strong><small>For approved resources</small></article>
      <article className="stat-card dashboard-stat"><div className="stat-icon healthy"><CircleDollarSign size={19}/></div><span>Department expenses</span><strong>{money(spent)}</strong><small>{monthName} {year}</small></article>
    </div>
    <div className="employee-dashboard-grid">
      <section className="panel recent-panel"><div className="chart-panel-heading"><div><h3>My resource requests</h3><p>Track every approval decision</p></div><Link to="/requests" className="panel-action">View requests <ArrowDownRight size={14}/></Link></div>
        {requests.length ? <div className="employee-list">{requests.slice(0, 5).map(request => <article key={request._id}><div className="employee-list-icon"><Server size={16}/></div><div className="employee-list-main"><strong>{request.service?.serviceName || 'Cloud resource'}</strong><span>{request.provider} · {money(request.estimatedMonthlyCost)} / month</span></div><span className={`request-status ${request.status.toLowerCase()}`}>{request.status}</span></article>)}</div> : <div className="chart-empty">No requests yet. Submit a resource request to get started.</div>}
      </section>
      <section className="panel recent-panel"><div className="chart-panel-heading"><div><h3>My approved resources</h3><p>Resources approved for ongoing use</p></div><span className="record-count">{approved.length} approved</span></div>
        {approved.length ? <div className="employee-approved-list">{approved.map(resource => <article key={resource._id}><div><strong>{resource.provider} · {resource.service?.serviceName}</strong><span>{resource.department}</span></div><b>{money(resource.estimatedMonthlyCost)}<small> / mo</small></b></article>)}</div> : <div className="chart-empty">Approved resources will appear here.</div>}
      </section>
    </div>
    <section className="panel recent-panel"><div className="chart-panel-heading"><div><h3>Department expense history</h3><p>Actual expenses for {user.department || 'Engineering'} in {monthName} {year}</p></div><Link to="/expenses" className="panel-action">View expenses <ArrowDownRight size={14}/></Link></div>
      {expenses.length ? <div className="table-wrap"><table><thead><tr><th>Provider</th><th>Service</th><th>Department</th><th>Resource request</th><th>Actual expense</th><th>Date</th></tr></thead><tbody>{expenses.map(expense => <tr key={expense._id}><td>{expense.provider}</td><td>{expense.service?.serviceName || '—'}</td><td>{expense.department || user.department}</td><td>{expense.resourceRequest ? <span className="status active">Linked</span> : '—'}</td><td className="amount-cell">{money(expense.amount)}</td><td>{new Date(expense.expenseDate).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table></div> : <div className="chart-empty">No actual expenses have been recorded for your department in this period.</div>}
    </section>
  </div>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get('/dashboard', { params: { month, year } })
      .then(response => { if (active) setData(response.data); })
      .catch(() => { if (active) setError('We could not load dashboard data. Please try again.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month, year]);

  const selectedMonth = new Date(year, month - 1).toLocaleString('en-IN', { month: 'long' });
  if (loading) return <div className="loading dashboard-loading">Loading your cloud spend overview…</div>;
  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <div className="empty-state">Dashboard data is not available.</div>;
  if (user.role !== 'Admin') return <EmployeeDashboard data={data} user={user} month={month} year={year}/>;

  const utilization = Math.max(0, data.utilization || 0);
  const utilizationTone = utilization >= 100 ? 'danger' : utilization >= 90 ? 'critical' : utilization >= 75 ? 'warning' : 'healthy';
  const budgetStatus = data.monthlyBudget
    ? utilization >= 100 ? 'Over budget' : utilization >= 90 ? 'Near limit' : utilization >= 75 ? 'Watch closely' : 'On track'
    : 'No budget set';
  const providerTotal = data.providerSpending.reduce((sum, item) => sum + item.amount, 0);

  const stats = [
    { label: 'Cloud spend', value: money(data.totalSpending), note: `${selectedMonth} ${year}`, icon: CircleDollarSign, tone: 'indigo' },
    { label: 'Monthly budget', value: money(data.monthlyBudget), note: data.monthlyBudget ? 'Organization-wide limit' : 'Set a budget to track usage', icon: Wallet, tone: 'violet' },
    { label: 'Pending requests', value: data.roleDashboard?.pendingRequests || 0, note: 'Need an approval decision', icon: ClipboardList, tone: 'warning' },
    { label: 'Approved resources', value: data.roleDashboard?.approvedResources || 0, note: `${money(data.roleDashboard?.approvedMonthlyEstimate)} estimated monthly`, icon: Server, tone: 'teal' },
    { label: 'Budget remaining', value: money(data.remainingBudget), note: data.remainingBudget < 0 ? 'Over budget this month' : 'Available this month', icon: ArrowDownRight, tone: data.remainingBudget < 0 ? 'rose' : 'teal' },
    { label: 'Budget used', value: `${utilization.toFixed(1)}%`, note: budgetStatus, icon: Gauge, tone: utilizationTone },
    { label: 'Exceeded alerts', value: data.roleDashboard?.budgetExceededAlerts || 0, note: 'Current month requires attention', icon: AlertTriangle, tone: 'danger' }
  ];

  return <div className="dashboard-page">
    <div className="dashboard-intro">
      <div>
        <div className="eyebrow"><Activity size={14}/> CLOUD FINANCIAL OVERVIEW</div>
        <h1>{user.role === 'Developer' ? `Welcome, ${user.name.split(' ')[0]}` : 'Cloud spend overview'}</h1>
        <p>Understand where your cloud budget goes and stay ahead of spend.</p>
      </div>
      <div className="dashboard-filters">
        <label><span>Reporting month</span><select value={month} onChange={event => setMonth(Number(event.target.value))}>
          {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2020, index).toLocaleString('en-IN', { month: 'long' })}</option>)}
        </select></label>
        <label><span>Year</span><select value={year} onChange={event => setYear(Number(event.target.value))}>
          {[year - 1, year, year + 1].map(value => <option key={value}>{value}</option>)}
        </select></label>
      </div>
    </div>

    <div className="stat-grid dashboard-stats admin-dashboard-stats">
      {stats.map(({ label, value, note, icon: Icon, tone }) => <article className="stat-card dashboard-stat" key={label}>
        <div className={`stat-icon ${tone}`}><Icon size={19}/></div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
        {label === 'Budget used' && data.monthlyBudget > 0 && <div className={`budget-meter ${utilizationTone}`}><span style={{ width: `${Math.min(utilization, 100)}%` }}/></div>}
      </article>)}
    </div>

    <div className="dashboard-section-title"><div><h2>Spending analysis</h2><p>Actual billing records for {year}</p></div><Link className="primary dashboard-review-link" to="/requests">Review requests <ClipboardList size={15}/></Link></div>
    <div className="dashboard-chart-grid">
      <ChartPanel title="Monthly spend trend" subtitle="Compare each month against the current year" className="trend-panel">
        {data.monthlyTrend.some(row => row.amount > 0) ? <ResponsiveContainer>
          <LineChart data={data.monthlyTrend} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#edf0f6" vertical={false}/>
            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }}/>
            <YAxis tickFormatter={compactMoney} tickLine={false} axisLine={false} width={48} tick={{ fill: '#8a94a6', fontSize: 11 }}/>
            <Tooltip formatter={value => money(value)} contentStyle={{ borderRadius: 10, border: '1px solid #e8ebf3', boxShadow: '0 8px 24px #17203312' }}/>
            <Line type="monotone" dataKey="amount" name="Spend" stroke="#5267e8" strokeWidth={3} dot={{ r: 3, fill: '#5267e8', strokeWidth: 0 }} activeDot={{ r: 6 }}/>
          </LineChart>
        </ResponsiveContainer> : <div className="chart-empty">Add expense records to see the yearly trend.</div>}
      </ChartPanel>
      <ChartPanel title="Department spending" subtitle={`Actual expenses by employee department in ${selectedMonth}`} className="department-panel">
        {data.roleDashboard?.departmentSpending?.length ? <ResponsiveContainer>
          <BarChart data={data.roleDashboard.departmentSpending} layout="vertical" margin={{ top: 4, right: 18, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#edf0f6" horizontal={false}/>
            <XAxis type="number" tickFormatter={compactMoney} tickLine={false} axisLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }}/>
            <YAxis type="category" dataKey="department" width={112} tickLine={false} axisLine={false} tick={{ fill: '#667085', fontSize: 11 }}/>
            <Tooltip formatter={value => money(value)}/>
            <Bar dataKey="amount" name="Department spend" fill="#18a7a0" radius={[0, 6, 6, 0]} barSize={18}/>
          </BarChart>
        </ResponsiveContainer> : <div className="chart-empty">Department expenses will appear here.</div>}
      </ChartPanel>
      <ChartPanel title="Spend by provider" subtitle="Provider share for the selected month">
        {data.providerSpending.length ? <div className="provider-chart-wrap">
          <div className="provider-donut"><ResponsiveContainer><PieChart>
            <Pie data={data.providerSpending} dataKey="amount" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">
              {data.providerSpending.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]}/>)}
            </Pie><Tooltip formatter={value => money(value)}/>
          </PieChart></ResponsiveContainer><div className="donut-total"><strong>{money(providerTotal)}</strong><span>total spend</span></div></div>
          <div className="provider-legend">{data.providerSpending.map((item, index) => <div key={item.name}><span className="legend-name"><i style={{ backgroundColor: colors[index % colors.length] }}/>{item.name}</span><strong>{money(item.amount)}</strong></div>)}</div>
        </div> : <div className="chart-empty">No provider spending recorded for this month.</div>}
      </ChartPanel>
      <ChartPanel title="Spend by cloud service" subtitle={`Largest service costs in ${selectedMonth}`} className="service-panel">
        {data.serviceSpending.length ? <ResponsiveContainer>
          <BarChart data={data.serviceSpending} layout="vertical" margin={{ top: 4, right: 18, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#edf0f6" horizontal={false}/>
            <XAxis type="number" tickFormatter={compactMoney} tickLine={false} axisLine={false} tick={{ fill: '#8a94a6', fontSize: 11 }}/>
            <YAxis type="category" dataKey="name" width={112} tickLine={false} axisLine={false} tick={{ fill: '#667085', fontSize: 11 }}/>
            <Tooltip formatter={value => money(value)}/>
            <Bar dataKey="amount" name="Spend" fill="#8064df" radius={[0, 6, 6, 0]} barSize={18}/>
          </BarChart>
        </ResponsiveContainer> : <div className="chart-empty">No service spend recorded for this month.</div>}
      </ChartPanel>
      <section className="panel dashboard-alert-panel">
        <div className="chart-panel-heading"><div><h3>Budget watch</h3><p>Monthly thresholds that need attention</p></div><span className={`budget-state ${utilizationTone}`}>{budgetStatus}</span></div>
        {data.activeAlerts?.length ? <div className="dashboard-alert-list">{data.activeAlerts.map(alert => <div className="dashboard-alert-item" key={alert._id}>
          <span className={`alert-icon ${alert.level.toLowerCase()}`}>{alert.level}</span><div><strong>{new Date(alert.year, alert.month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</strong><p>{alert.message}</p></div>
        </div>)}</div> : <div className="dashboard-alert-empty"><span className="healthy-dot"/>All monitored budgets are below the warning threshold.</div>}
        {data.monthlyBudget > 0 && <div className="selected-budget"><span>{selectedMonth} budget progress</span><strong>{money(data.totalSpending)} <small>of {money(data.monthlyBudget)}</small></strong><div className={`budget-meter ${utilizationTone}`}><span style={{ width: `${Math.min(utilization, 100)}%` }}/></div></div>}
      </section>
    </div>

    <section className="panel recent-panel">
      <div className="chart-panel-heading"><div><h3>Recent expenses</h3><p>Latest records for {selectedMonth} {year}</p></div><span className="record-count">{data.recentExpenses.length} records</span></div>
      {data.recentExpenses.length ? <div className="table-wrap"><table><thead><tr><th>Provider</th><th>Service</th><th>Description</th><th>Amount</th><th>Date</th></tr></thead><tbody>{data.recentExpenses.map(expense => <tr key={expense._id}>
        <td><span className={`provider-dot ${expense.provider.toLowerCase()}`}/>{expense.provider}</td><td>{expense.service?.serviceName || '—'}</td><td>{expense.description || '—'}</td><td className="amount-cell">{money(expense.amount)}</td><td>{new Date(expense.expenseDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
      </tr>)}</tbody></table></div> : <div className="chart-empty">No expenses for this period. Add a manual expense or import a CSV to get started.</div>}
    </section>
  </div>;
}
