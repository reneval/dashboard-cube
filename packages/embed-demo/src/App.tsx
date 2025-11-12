import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { Navigation } from './components/Navigation';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { BasicEmbedding } from './pages/BasicEmbedding';
import { FilterControls } from './pages/FilterControls';
import { DashboardBuilder } from './pages/DashboardBuilder';
import { Dashboards } from './pages/Dashboards';
import { EmbedViewer } from './pages/EmbedViewer';

// Create a client for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/embed" element={<EmbedViewer />} />

              {/* Protected routes */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg)' }}>
                      <Navigation />
                      <main id="main">
                        <Routes>
                          <Route path="/" element={<Home />} />
                          <Route path="/basic-embedding" element={<BasicEmbedding />} />
                          <Route path="/filter-controls" element={<FilterControls />} />
                          <Route path="/dashboards" element={<Dashboards />} />
                          <Route path="/dashboard-builder" element={<DashboardBuilder />} />
                        </Routes>
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
