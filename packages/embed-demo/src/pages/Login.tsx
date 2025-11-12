import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Mail, Lock, LogIn, AlertCircle, Info } from 'lucide-react';

export const Login = () => {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin123');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const { login, error: authError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setIsSubmitting(true);

    try {
      await login({ email, password });
      navigate('/');
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'An error occurred during login');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-muted)', padding: 'var(--space-5)' }}>
      <div className="ui-card ui-fade-in" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-4)' }}>
            <div className="ui-feature-card-icon" style={{ margin: 0 }}>
              <LayoutDashboard size={32} />
            </div>
          </div>
          <h1 className="ui-text-3xl ui-font-bold" style={{ marginBottom: 'var(--space-2)' }}>
            Dashboard Embed Demo
          </h1>
          <p className="ui-text-sm ui-muted">
            Sign in to continue
          </p>
        </div>

        {displayError && (
          <div className="ui-info-box danger" style={{ marginBottom: 'var(--space-5)' }}>
            <AlertCircle className="ui-info-box-icon" />
            <div className="ui-info-box-content">{displayError}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="ui-form-group">
            <label htmlFor="email" className="ui-form-label">
              <Mail size={14} style={{ display: 'inline', marginRight: '6px' }} />
              Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="ui-input"
              placeholder="admin@example.com"
            />
          </div>

          <div className="ui-form-group">
            <label htmlFor="password" className="ui-form-label">
              <Lock size={14} style={{ display: 'inline', marginRight: '6px' }} />
              Password
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="ui-input"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="ui-btn ui-primary ui-btn-lg"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-2)',
              marginTop: 'var(--space-2)'
            }}
          >
            {isSubmitting ? (
              <>
                <div className="ui-spinner" />
                Signing in...
              </>
            ) : (
              <>
                <LogIn size={18} />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="ui-info-box info" style={{ marginTop: 'var(--space-5)' }}>
          <Info className="ui-info-box-icon" />
          <div className="ui-info-box-content">
            <div className="ui-font-semibold" style={{ marginBottom: 'var(--space-1)' }}>
              Demo Credentials
            </div>
            <div className="ui-text-sm">Email: admin@example.com</div>
            <div className="ui-text-sm">Password: admin123</div>
          </div>
        </div>
      </div>
    </div>
  );
};
