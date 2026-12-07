import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Card } from '../components/ui';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unexpected rendering error',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled React ErrorBoundary error:', error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '48px 24px', maxWidth: '540px', margin: '0 auto' }}>
          <Card title="Application Error" subtitle={this.state.message}>
            <Button variant="primary" onClick={() => window.location.assign('/login')}>
              Reload Application
            </Button>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

