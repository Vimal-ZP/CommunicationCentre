import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@/layouts/MainLayout';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import TemplatesPage from '@/pages/TemplatesPage';
import TemplateDetailPage from '@/pages/TemplateDetailPage';
import ApplicationsPage from '@/pages/ApplicationsPage';
import MessagesPage from '@/pages/MessagesPage';
import MessageDetailPage from '@/pages/MessageDetailPage';
import ProvidersPage from '@/pages/ProvidersPage';
import ChannelsPage from '@/pages/ChannelsPage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import TenantsPage from '@/pages/TenantsPage';
import EventMappingsPage from '@/pages/EventMappingsPage';
import RetryQueuePage from '@/pages/RetryQueuePage';
import RBACPage from '@/pages/RBACPage';
import LoadingScreen from '@/components/LoadingScreen';
import { useAuth } from '@/hooks/useAuth';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen message="Authenticating..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="templates/:id" element={<TemplateDetailPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="messages/:id" element={<MessageDetailPage />} />
        <Route path="providers" element={<ProvidersPage />} />
        <Route path="channels" element={<ChannelsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="tenants" element={<TenantsPage />} />
        <Route path="events" element={<EventMappingsPage />} />
        <Route path="retry-queue" element={<RetryQueuePage />} />
        <Route path="rbac" element={<RBACPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
