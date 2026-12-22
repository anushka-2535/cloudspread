import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Services from './pages/Services';
import Expenses from './pages/Expenses';
import Import from './pages/Import';
import Budgets from './pages/Budgets';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';
import Team from './pages/Team';
import Settings from './pages/Settings';
import Home from './pages/Home';
import Requests from './pages/Requests';

function Protected() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
function Admin() {
  const { user } = useAuth();
  return user?.role === 'Admin' ? <Outlet /> : <Navigate to="/dashboard" replace />;
}
export default function App() {
  return <AuthProvider><BrowserRouter><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route element={<Protected />}><Route element={<Layout />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/services" element={<Services />} />
      <Route path="/expenses" element={<Expenses />} />
      <Route path="/requests" element={<Requests />} />
      <Route element={<Admin />}><Route path="/import" element={<Import />} /><Route path="/budgets" element={<Budgets />} /><Route path="/team" element={<Team />} /></Route>
      <Route path="/alerts" element={<Alerts />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/settings" element={<Settings />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes></BrowserRouter></AuthProvider>;
}
