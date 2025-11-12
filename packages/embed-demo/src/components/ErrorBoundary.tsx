import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCw, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="ui-empty-state" style={{ minHeight: '400px', padding: 'var(--space-8)' }}>
          <div className="ui-card" style={{ maxWidth: '600px', width: '100%' }}>
            <div className="ui-info-box danger" style={{ marginBottom: 'var(--space-6)' }}>
              <AlertTriangle className="ui-info-box-icon" style={{ width: 48, height: 48 }} />
              <div style={{ flex: 1, textAlign: 'center' }}>
                <h2 className="ui-text-2xl ui-font-bold" style={{ marginBottom: 'var(--space-2)' }}>
                  Something went wrong
                </h2>
              </div>
            </div>

            <div className="ui-text-sm" style={{ marginBottom: 'var(--space-6)', color: 'var(--text-muted)' }}>
              <details style={{ cursor: 'pointer' }}>
                <summary className="ui-font-semibold" style={{ marginBottom: 'var(--space-2)' }}>
                  Error details
                </summary>
                <div className="ui-codeblock" style={{ marginTop: 'var(--space-2)' }}>
                  <pre style={{ fontSize: '0.75rem', color: '#e2e8f0' }}>
                    <div style={{ marginBottom: 'var(--space-2)' }}>
                      <strong>Message:</strong> {this.state.error?.message}
                    </div>
                    {this.state.error?.stack && (
                      <div>
                        <strong>Stack:</strong>
                        <div style={{ marginTop: 'var(--space-1)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {this.state.error.stack}
                        </div>
                      </div>
                    )}
                  </pre>
                </div>
              </details>
            </div>

            <div className="ui-btn-group" style={{ justifyContent: 'center' }}>
              <button onClick={this.handleReset} className="ui-btn ui-danger">
                <RotateCw size={16} />
                Try Again
              </button>
              <button onClick={() => window.location.reload()} className="ui-btn">
                <RefreshCw size={16} />
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
