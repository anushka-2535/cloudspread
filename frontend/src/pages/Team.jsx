import { useEffect, useState } from 'react';
import api from '../api/client';
import { DEPARTMENT_SUGGESTIONS } from '../constants/departments';

const emptyMember = { name: '', email: '', password: '', department: '', role: 'Developer' };
const roleName = role => role === 'Developer' ? 'Employee' : role;

export default function Team() {
  const [users, setUsers] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(emptyMember);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'Developer', department: '', password: '', active: true });

  const load = () => api.get('/users').then(response => setUsers(response.data));
  useEffect(() => { load(); }, []);

  const submit = async event => {
    event.preventDefault();
    try {
      await api.post('/users', form);
      setShow(false);
      setForm(emptyMember);
      setMessage('Employee account created');
      load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to create account');
    }
  };

  const toggle = async member => {
    try {
      await api.put(`/users/${member._id}`, { active: !member.active });
      setMessage('Account status updated');
      load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to update account');
    }
  };

  const openEdit = member => {
    setEditing(member);
    setEditForm({
      name: member.name,
      email: member.email,
      role: member.role,
      department: member.department || 'Engineering',
      password: '',
      active: member.active
    });
  };

  const saveEdit = async event => {
    event.preventDefault();
    try {
      await api.put(`/users/${editing._id}`, {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        department: editForm.department,
        active: editForm.active,
        ...(editForm.password ? { password: editForm.password } : {})
      });
      setEditing(null);
      setMessage('Team member updated');
      load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to update team member');
    }
  };

  return <>
    <div className="page-heading">
      <div><h1>Team Management</h1><p>Manage employee accounts, departments, and access.</p></div>
      <button className="primary" onClick={() => setShow(true)}>+ Add employee</button>
    </div>
    {message && <div className="alert">{message}</div>}
    <div className="panel table-wrap">
      <table><thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{users.map(member => <tr key={member._id}>
          <td>{member.name}</td><td>{member.email}</td><td>{member.department || 'Engineering'}</td>
          <td>{roleName(member.role)}</td>
          <td><span className={`status ${member.active ? 'active' : 'inactive'}`}>{member.active ? 'Active' : 'Inactive'}</span></td>
          <td><button className="secondary" onClick={() => openEdit(member)}>Edit</button>{' '}
            <button className="secondary" onClick={() => toggle(member)}>{member.active ? 'Deactivate' : 'Activate'}</button></td>
        </tr>)}</tbody>
      </table>
      {!users.length && <div className="empty-state">No team members found.</div>}
    </div>

    {show && <div className="modal-backdrop"><form className="modal" onSubmit={submit}>
      <div className="modal-heading"><h2>Add employee</h2><button type="button" onClick={() => setShow(false)}>×</button></div>
      <label>Name<input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })}/></label>
      <label>Email<input type="email" required value={form.email} onChange={event => setForm({ ...form, email: event.target.value })}/></label>
      <label>Department<input required maxLength="80" list="new-department-options" placeholder="Choose or enter a department" value={form.department} onChange={event => setForm({ ...form, department: event.target.value })}/><datalist id="new-department-options">{DEPARTMENT_SUGGESTIONS.map(department => <option key={department} value={department}/>)}</datalist></label>
      <label>Temporary password<input type="password" minLength="8" required value={form.password} onChange={event => setForm({ ...form, password: event.target.value })}/></label>
      <label>Role<select value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}><option value="Developer">Employee</option><option value="Admin">Admin</option></select></label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button><button className="primary">Create account</button></div>
    </form></div>}

    {editing && <div className="modal-backdrop"><form className="modal" onSubmit={saveEdit}>
      <div className="modal-heading"><h2>Edit team member</h2><button type="button" onClick={() => setEditing(null)}>×</button></div>
      <label>Name<input required value={editForm.name} onChange={event => setEditForm({ ...editForm, name: event.target.value })}/></label>
      <label>Email<input type="email" required value={editForm.email} onChange={event => setEditForm({ ...editForm, email: event.target.value })}/></label>
      <label>Department<input required maxLength="80" list="edit-department-options" value={editForm.department} onChange={event => setEditForm({ ...editForm, department: event.target.value })}/><datalist id="edit-department-options">{DEPARTMENT_SUGGESTIONS.map(department => <option key={department} value={department}/>)}</datalist></label>
      <label>Role<select value={editForm.role} onChange={event => setEditForm({ ...editForm, role: event.target.value })}><option value="Developer">Employee</option><option value="Admin">Admin</option></select></label>
      <label>Reset password<input type="password" minLength="8" placeholder="Leave blank to keep unchanged" value={editForm.password} onChange={event => setEditForm({ ...editForm, password: event.target.value })}/></label>
      <label className="checkbox-label"><input type="checkbox" checked={editForm.active} onChange={event => setEditForm({ ...editForm, active: event.target.checked })}/> Account active</label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button><button className="primary">Save changes</button></div>
    </form></div>}
  </>;
}
