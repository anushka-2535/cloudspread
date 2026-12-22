import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Clock3, Plus, Server, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(value || 0);

function StatusBadge({ status }) {
  return <span className={`request-status ${status.toLowerCase()}`}>{status}</span>;
}

export default function Requests() {
  const { user } = useAuth();
  const isAdmin = user.role === 'Admin';
  const [requests, setRequests] = useState([]);
  const [budgetContext, setBudgetContext] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ service: '', estimatedMonthlyCost: '', justification: '' });
  const [reviewing, setReviewing] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setError('');
    try {
      const { data } = await api.get('/requests');
      setRequests(data.items);
      setBudgetContext(data.budgetContext);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load resource requests.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
    if (!isAdmin) api.get('/services', { params: { status: 'active' } })
      .then(({ data }) => setServices(data))
      .catch(serviceError => setError(serviceError.response?.data?.message || 'Could not load active cloud services.'));
  }, []);

  const submitRequest = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/requests', form);
      setShowForm(false);
      setForm({ service: '', estimatedMonthlyCost: '', justification: '' });
      setNotice('Your resource request was submitted for review.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit the request.');
    } finally {
      setSaving(false);
    }
  };

  const review = async status => {
    if (!reviewing) return;
    if (status === 'Rejected' && reviewNote.trim().length < 3) {
      setReviewError('Add a short reason before rejecting this request.');
      return;
    }
    setSaving(true);
    setReviewError('');
    try {
      await api.put(`/requests/${reviewing._id}/review`, { status, reviewNote });
      setReviewing(null);
      setNotice(`Request ${status.toLowerCase()}.`);
      await load();
    } catch (reviewRequestError) {
      const response = reviewRequestError.response?.data;
      if (response?.requiresOverride) {
        const check = response.budgetContext;
        const summary = check.hasBudget
          ? `This request would bring projected monthly costs to ${money(check.projectedAfterApproval)} against a ${money(check.budgetAmount)} budget. Approve anyway?`
          : 'No budget is configured for this month. Approve this request anyway?';
        if (window.confirm(`${response.message}\n\n${summary}`)) {
          try {
            await api.put(`/requests/${reviewing._id}/review`, { status, reviewNote, budgetOverride: true });
            setReviewing(null);
            setNotice('Request approved with budget override.');
            await load();
          } catch (overrideError) {
            setReviewError(overrideError.response?.data?.message || 'The approval could not be completed.');
          }
        }
      } else {
        setReviewError(response?.message || 'Could not review this request.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading resource requests…</div>;
  const pendingCount = requests.filter(request => request.status === 'Pending').length;
  const approvedRequests = requests.filter(request => request.status === 'Approved');
  const approvedMonthlyCost = approvedRequests.reduce((total, request) => total + request.estimatedMonthlyCost, 0);

  return <div className="requests-page">
    <div className="page-heading">
      <div>
        <h1>Resource Requests</h1>
        <p>{isAdmin ? 'Review employee requests and check their monthly budget impact.' : 'Request cloud resources and track each approval decision.'}</p>
      </div>
      {!isAdmin && <button className="primary" onClick={() => setShowForm(true)}><Plus size={16}/> New resource request</button>}
    </div>

    {notice && <div className="alert request-notice"><Check size={16}/>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
    {error && <div className="alert error">{error}</div>}

    {isAdmin ? <>
      <div className="request-summary">
        <article className="panel"><span>Pending review</span><strong>{pendingCount}</strong><small>Awaiting an admin decision</small></article>
        <article className="panel"><span>Approved resources</span><strong>{approvedRequests.length}</strong><small>{money(approvedMonthlyCost)} estimated monthly</small></article>
        <article className="panel"><span>Available budget outlook</span><strong>{budgetContext?.hasBudget ? money(budgetContext.availableBeforeApproval) : 'Not set'}</strong><small>{budgetContext?.hasBudget ? `After ${money(budgetContext.projectedBeforeApproval)} projected monthly cost` : 'Set this month’s budget to verify requests'}</small></article>
      </div>
      {!budgetContext?.hasBudget && <div className="budget-callout"><AlertTriangle size={17}/><span>No budget is configured for the current month. An admin can still approve a request after confirming the budget override.</span></div>}
      {budgetContext?.hasBudget && budgetContext.availableBeforeApproval < 0 && <div className="budget-callout"><AlertTriangle size={17}/><span>Projected monthly commitments exceed the budget by {money(Math.abs(budgetContext.availableBeforeApproval))}. Any additional approvals require confirmation.</span></div>}
      <div className="panel table-wrap request-table">
        <table><thead><tr><th>Employee</th><th>Department</th><th>Resource</th><th>Est. monthly</th><th>Business justification</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{requests.map(request => <tr key={request._id}>
            <td><strong>{request.requestedBy?.name || 'Employee'}</strong><small>{request.requestedBy?.email}</small></td>
            <td>{request.department}</td>
            <td><span className={`provider ${request.provider}`}>{request.provider}</span><small>{request.service?.serviceName}</small></td>
            <td className="request-amount">{money(request.estimatedMonthlyCost)}</td>
            <td className="request-justification">{request.justification}</td>
            <td><StatusBadge status={request.status}/></td>
            <td>{request.status === 'Pending' ? <button className="secondary" onClick={() => { setReviewing(request); setReviewNote(''); setReviewError(''); }}>Review</button> : <span className="request-review-note">{request.reviewNote || `Reviewed by ${request.reviewedBy?.name || 'Admin'}`}</span>}</td>
          </tr>)}</tbody>
        </table>
        {!requests.length && <div className="empty-state">No resource requests yet. Employee requests will appear here.</div>}
      </div>
    </> : <>
      <div className="request-summary employee-summary">
        <article className="panel"><span>My requests</span><strong>{requests.length}</strong><small>{pendingCount} currently pending</small></article>
        <article className="panel"><span>Approved resources</span><strong>{approvedRequests.length}</strong><small>Ready to use</small></article>
        <article className="panel"><span>Estimated monthly cost</span><strong>{money(approvedMonthlyCost)}</strong><small>Across approved resources</small></article>
      </div>
      <div className="request-card-list">
        {requests.map(request => <article className="panel employee-request-card" key={request._id}>
          <div className="employee-request-top"><span className={`request-provider ${request.provider}`}><Server size={16}/>{request.provider}</span><StatusBadge status={request.status}/></div>
          <h2>{request.service?.serviceName || 'Cloud service'}</h2>
          <p className="request-department">{request.department} · Requested {new Date(request.createdAt).toLocaleDateString('en-IN')}</p>
          <p className="request-justification">{request.justification}</p>
          <div className="employee-request-foot"><span>Estimated monthly cost</span><strong>{money(request.estimatedMonthlyCost)}</strong></div>
          {request.reviewNote && <div className="employee-review-note"><strong>Admin note</strong><p>{request.reviewNote}</p></div>}
        </article>)}
      </div>
      {!requests.length && <div className="panel empty-state"><Clock3 size={22}/><p>You haven’t requested a cloud resource yet.</p><button className="primary" onClick={() => setShowForm(true)}>Create your first request</button></div>}
    </>}

    {showForm && <div className="modal-backdrop"><form className="modal" onSubmit={submitRequest}>
      <div className="modal-heading"><h2>Request a cloud resource</h2><button type="button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div>
      <p className="form-context">Your manager will review the monthly cost estimate and business need.</p>
      <label>Cloud service<select required value={form.service} onChange={event => setForm({ ...form, service: event.target.value })}>
        <option value="">Choose an active service</option>{services.map(service => <option key={service._id} value={service._id}>{service.provider} · {service.serviceName}</option>)}
      </select></label>
      <label>Estimated monthly cost (INR)<input type="number" min="0.01" step="0.01" required value={form.estimatedMonthlyCost} onChange={event => setForm({ ...form, estimatedMonthlyCost: event.target.value })}/></label>
      <label>Department<input value={user.department || 'Engineering'} disabled/></label>
      <label>Business justification<textarea minLength="8" maxLength="1000" required placeholder="What work will this resource support?" value={form.justification} onChange={event => setForm({ ...form, justification: event.target.value })}/></label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="primary" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</button></div>
    </form></div>}

    {reviewing && <div className="modal-backdrop"><div className="modal review-modal">
      <div className="modal-heading"><h2>Review resource request</h2><button type="button" onClick={() => setReviewing(null)} aria-label="Close">×</button></div>
      <div className="review-resource"><span className={`provider ${reviewing.provider}`}>{reviewing.provider}</span><strong>{reviewing.service?.serviceName}</strong><b>{money(reviewing.estimatedMonthlyCost)}<small> / month</small></b></div>
      <p className="review-requester">{reviewing.requestedBy?.name} · {reviewing.department}</p>
      <div className="review-justification">{reviewing.justification}</div>
      {budgetContext?.hasBudget && <div className="review-budget-context"><span>Budget available before request</span><strong>{money(budgetContext.availableBeforeApproval)}</strong><small>Current projected spend: {money(budgetContext.projectedBeforeApproval)} of {money(budgetContext.budgetAmount)}</small></div>}
      {reviewError && <div className="alert error">{reviewError}</div>}
      <label>Review note<textarea maxLength="1000" placeholder="Optional for approval; required for rejection" value={reviewNote} onChange={event => setReviewNote(event.target.value)}/></label>
      <div className="modal-actions review-actions"><button type="button" className="danger" disabled={saving} onClick={() => review('Rejected')}><X size={14}/> Reject</button><button type="button" className="primary" disabled={saving} onClick={() => review('Approved')}><Check size={14}/> Approve</button></div>
    </div></div>}
  </div>;
}
