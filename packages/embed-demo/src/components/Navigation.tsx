import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Home, Box, Filter, Palette, LogOut, User } from 'lucide-react';

export const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/dashboards', label: 'My Dashboards', icon: LayoutDashboard },
    { path: '/basic-embedding', label: 'Basic Embedding', icon: Box },
    { path: '/filter-controls', label: 'Filter Controls', icon: Filter },
    { path: '/dashboard-builder', label: 'Dashboard Builder', icon: Palette },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="ui-topbar">
      <div className="ui-container ui-hstack" style={{ justifyContent: 'space-between', padding: '12px var(--space-5)' }}>
        <a href="#main" className="ui-visually-hidden-focusable">Skip to content</a>

        <div className="ui-hstack" style={{ gap: 'var(--space-2)' }}>
          <LayoutDashboard size={24} style={{ color: 'var(--primary)' }} />
          <h1 className="ui-text-lg ui-font-bold" style={{ margin: 0 }}>Embed SDK Demo</h1>
        </div>

        <div className="ui-hstack" style={{ gap: 'var(--space-2)' }}>
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`ui-nav-link ${active ? 'active' : ''}`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}

          <div className="ui-hstack" style={{ marginLeft: 'var(--space-2)', paddingLeft: 'var(--space-3)', borderLeft: '1px solid var(--border)', gap: 'var(--space-2)' }}>
            <div className="ui-hstack" style={{ gap: 'var(--space-2)' }}>
              <User size={16} className="ui-text-muted" />
              <span className="ui-text-sm ui-muted">{user?.email}</span>
            </div>
            <button onClick={handleLogout} className="ui-btn ui-danger ui-btn-sm">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};
