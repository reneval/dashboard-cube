import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="ui-loading" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-muted)' }}>
        <Shield size={48} style={{ color: 'var(--primary)' }} />
        <div className="ui-spinner lg" />
        <div className="ui-text-lg ui-font-semibold" style={{ color: 'var(--text)' }}>
          Loading...
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Render children if authenticated
  return <>{children}</>;
};
