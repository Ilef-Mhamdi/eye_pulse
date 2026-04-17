import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100%',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #FEFCF9 0%, #F9F5EF 100%)',
            padding: '2rem',
            fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: '500px',
              textAlign: 'center',
              background: '#FFFFFF',
              borderRadius: '2rem',
              padding: '3rem 2rem',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.08)',
              border: '1px solid rgba(217, 198, 176, 0.3)',
            }}
          >
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
            <h1 style={{ color: '#2E241F', marginBottom: '0.5rem', fontSize: '1.5rem' }}>
              Oops, something went wrong
            </h1>
            <p style={{ color: '#9B8A74', marginBottom: '1.5rem', lineHeight: '1.6' }}>
              We encountered an unexpected error. Please try refreshing the page or clearing your browser cache.
            </p>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details
                style={{
                  marginTop: '1rem',
                  padding: '1rem',
                  background: '#FEFCF9',
                  borderRadius: '1rem',
                  textAlign: 'left',
                  fontSize: '0.75rem',
                  color: '#5E4B38',
                  border: '1px solid rgba(199, 168, 123, 0.15)',
                }}
              >
                <summary style={{ cursor: 'pointer', fontWeight: 600, marginBottom: '0.5rem' }}>
                  Error Details
                </summary>
                <pre
                  style={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    overflow: 'auto',
                    maxHeight: '200px',
                    margin: '0.5rem 0 0 0',
                  }}
                >
                  {this.state.error?.toString()}
                  {'\n\n'}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button
                onClick={() => window.location.reload()}
                style={{
                  flex: 1,
                  padding: '0.75rem 1.5rem',
                  background: 'linear-gradient(135deg, #E8DBC8, #D9C6B0)',
                  border: 'none',
                  borderRadius: '2rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: '#2E241F',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 8px 20px rgba(199, 168, 123, 0.3)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }}
              >
                Refresh Page
              </button>
              <button
                onClick={() => (window.location.href = '/dashboard')}
                style={{
                  flex: 1,
                  padding: '0.75rem 1.5rem',
                  background: 'transparent',
                  border: '2px solid #D9C6B0',
                  borderRadius: '2rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: '#2E241F',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                onMouseOver={(e) => {
                  e.target.style.background = 'rgba(217, 198, 176, 0.1)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'transparent';
                }}
              >
                Go Home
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
