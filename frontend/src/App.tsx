import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import Landing from './pages/Landing/Landing';
import Login from './pages/Login/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import Assistant from './pages/Assistant/Assistant';
import BusinessIntelligence from './pages/BusinessIntelligence/BusinessIntelligence';
import CreditAssistant from './pages/CreditAssistant/CreditAssistant';
import LoanDetails from './pages/LoanDetails/LoanDetails';
import Applications from './pages/Applications/Applications';
import Insurance from './pages/Insurance/Insurance';
import Claims from './pages/Claims/Claims';
import Repayments from './pages/Repayments/Repayments';
import Profile from './pages/Profile/Profile';
import Admin from './pages/Admin/Admin';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm text-[#64748B]">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/assistant" element={<ProtectedRoute><Assistant /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><BusinessIntelligence /></ProtectedRoute>} />
          <Route path="/credit" element={<ProtectedRoute><CreditAssistant /></ProtectedRoute>} />
          <Route path="/loan-details" element={<ProtectedRoute><LoanDetails /></ProtectedRoute>} />
          <Route path="/applications" element={<ProtectedRoute><Applications /></ProtectedRoute>} />
          <Route path="/insurance" element={<ProtectedRoute><Insurance /></ProtectedRoute>} />
          <Route path="/claims" element={<ProtectedRoute><Claims /></ProtectedRoute>} />
          <Route path="/repayments" element={<ProtectedRoute><Repayments /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
