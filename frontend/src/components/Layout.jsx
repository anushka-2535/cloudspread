import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Server, ReceiptText, WalletCards, Bell, FileBarChart, Users, Settings, LogOut, Menu, X, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = [
    ['/dashboard', LayoutDashboard, 'Dashboard'],
    ['/services', Server, 'Cloud Services'],
    ['/requests', ClipboardList, 'Resource Requests'],
    ['/expenses', ReceiptText, 'Expenses'],
    ...(user.role === 'Admin' ? [['/budgets', WalletCards, 'Budgets']] : []),
    ['/alerts', Bell, 'Alerts'],
    ['/reports', FileBarChart, 'Reports'],
    ...(user.role === 'Admin' ? [['/team', Users, 'Team Management']] : []),
    ['/settings', Settings, 'Settings']
  ];
  const doLogout = () => { logout(); window.location.assign('/'); };
  return (
    <div className="app-shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="brand"><div className="brand-mark">C</div><div className="brand-copy"><span>CloudSpend</span><small>FINOPS WORKSPACE</small></div><button className="mobile-close" onClick={() => setOpen(false)}><X size={18}/></button></div>
        <nav>{items.map(([to, Icon, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)}><Icon size={18}/><span>{label}</span></NavLink>)}</nav>
        <button className="logout" onClick={doLogout}><LogOut size={18}/>Logout</button>
      </aside>
      {open && <button className="overlay" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <main>
        <header className="topbar">
          <button className="menu-button" onClick={() => setOpen(true)}><Menu size={20}/></button>
          <div className="topbar-title"><span>Workspace</span><strong>Cloud cost management</strong></div>
          <div className="profile"><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><div><strong>{user.name}</strong><span className="role-pill">{user.role === 'Developer' ? 'Employee' : user.role}</span></div></div>
        </header>
        <div className="content"><Outlet /></div>
      </main>
    </div>
  );
}
