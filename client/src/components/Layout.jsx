import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from './Alert.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [error, setError] = useState('');

  async function handleLogout() {
    try {
      await logout();
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">FinTrack</span>
          <nav aria-label="Main">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/transactions">Transactions</NavLink>
            <NavLink to="/budgets">Budgets</NavLink>
          </nav>
          <div className="account">
            <span className="account-name">{user.name}</span>
            <button type="button" className="button quiet" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="page">
        {error && <Alert message={error} />}
        {/* The key resets the boundary when the user moves to another page. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </>
  );
}

