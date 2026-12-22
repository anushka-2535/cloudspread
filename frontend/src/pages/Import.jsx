import { useState } from 'react';
import api from '../api/client';

export default function Import() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const downloadTemplate = () => {
    const csv = 'provider,serviceName,amount,expenseDate,description\nAWS,EC2,1500,2026-12-21,Compute usage';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'cloudspend-expense-template.csv'; a.click(); URL.revokeObjectURL(url);
  };
  const previewFile = async e => {
    e.preventDefault(); if (!file) return;
    setLoading(true); setMessage('');
    const form = new FormData(); form.append('file', file);
    try { const { data } = await api.post('/import/preview', form); setPreview(data); if (data.failedCount) setMessage('Fix the validation errors before importing'); }
    catch (err) { setPreview(null); setMessage(err.response?.data?.message || 'Unable to preview CSV'); }
    finally { setLoading(false); }
  };
  const confirm = async () => {
    setLoading(true); setMessage('');
    try { const { data } = await api.post('/import/confirm', { importId: preview.importId }); setMessage(`${data.importedRows} expenses imported successfully`); setPreview(null); setFile(null); }
    catch (err) { setMessage(err.response?.data?.message || 'Import failed'); }
    finally { setLoading(false); }
  };
  return <>
    <div className="page-heading"><div><h1>CSV Import</h1><p>Preview and validate expense records</p></div><button className="secondary" onClick={downloadTemplate}>Download template</button></div>
    {message && <div className="alert">{message}</div>}
    <div className="panel import-panel"><form onSubmit={previewFile}><label>CSV file (maximum 2 MB)<input type="file" accept=".csv,text/csv" onChange={e => setFile(e.target.files[0])}/></label><button className="primary" disabled={loading || !file}>{loading ? 'Processing...' : 'Preview file'}</button></form></div>
    {preview && <div className="panel"><div className="panel-heading"><h3>CSV preview</h3><div className="badge-row"><span className="status active">{preview.importedCount} valid</span><span className="status inactive">{preview.failedCount} failed</span>{preview.duplicate && <span className="status warning">Duplicate file detected</span>}</div></div>
      <div className="table-wrap"><table><thead><tr><th>Row</th><th>Provider</th><th>Service</th><th>Amount</th><th>Date</th><th>Result</th></tr></thead><tbody>{preview.rows.map(r => <tr key={r.row}><td>{r.row}</td><td>{r.provider}</td><td>{r.serviceName}</td><td>{r.amount}</td><td>{r.expenseDate}</td><td>{r.valid ? <span className="status active">Valid</span> : <span className="status inactive">{r.errors.join('; ')}</span>}</td></tr>)}</tbody></table></div>
      <div className="modal-actions"><button className="primary" disabled={preview.failedCount > 0 || preview.duplicate || loading} onClick={confirm}>Confirm import</button></div>
    </div>}
  </>;
}
