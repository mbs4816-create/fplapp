import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Players from './pages/Players';
import SquadBuilder from './pages/SquadBuilder';
import TransferOptimizer from './pages/TransferOptimizer';
import TemplateAnalysis from './pages/TemplateAnalysis';
import Simulation from './pages/Simulation';
import Fixtures from './pages/Fixtures';
import Subscription from './pages/Subscription';
import CheckoutSuccess from './pages/CheckoutSuccess';
import CheckoutCancel from './pages/CheckoutCancel';
import Login from './pages/Login';
import Register from './pages/Register';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-fpl-green"></div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/checkout/success" element={<CheckoutSuccess />} />
      <Route path="/checkout/cancel" element={<CheckoutCancel />} />
      
      {/* Protected routes */}
      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="players" element={<Players />} />
        <Route path="squad-builder" element={<SquadBuilder />} />
        <Route path="transfer-optimizer" element={<TransferOptimizer />} />
        <Route path="template-analysis" element={<TemplateAnalysis />} />
        <Route path="simulation" element={<Simulation />} />
        <Route path="fixtures" element={<Fixtures />} />
        <Route path="subscription" element={<Subscription />} />
      </Route>
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
