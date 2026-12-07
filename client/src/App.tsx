import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './app/ErrorBoundary';
import { AppRouter } from './app/router';
import { AuthProvider } from './contexts/AuthContext';

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
