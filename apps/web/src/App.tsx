import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';
import LoginPage from './pages/LoginPage';
import CSVManager from './components/csv/CSVManager';
import WorkflowListPage from './pages/WorkflowListPage';
import WorkflowEditorPage from './pages/WorkflowEditorPage';
import ExecutionsPage from './pages/ExecutionsPage';
import CredentialsPage from './pages/CredentialsPage';
import TemplatesPage from './pages/TemplatesPage';
import EnvironmentsPage from './pages/EnvironmentsPage';
import SettingsPage from './pages/SettingsPage';
import UsersPage from './pages/UsersPage';
import { useAuthStore } from './stores/auth';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated() ? <>{children}</> : <Navigate to="/login" />;
}

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        {children}
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<PrivateRoute><AppLayout><WorkflowListPage /></AppLayout></PrivateRoute>} />
        <Route path="/workflow/:id" element={<PrivateRoute><AppLayout><WorkflowEditorPage /></AppLayout></PrivateRoute>} />
        <Route path="/executions" element={<PrivateRoute><AppLayout><ExecutionsPage /></AppLayout></PrivateRoute>} />
        <Route path="/credentials" element={<PrivateRoute><AppLayout><CredentialsPage /></AppLayout></PrivateRoute>} />
        <Route path="/templates" element={<PrivateRoute><AppLayout><TemplatesPage /></AppLayout></PrivateRoute>} />
        <Route path="/environments" element={<PrivateRoute><AppLayout><EnvironmentsPage /></AppLayout></PrivateRoute>} />
        <Route path="/csv" element={<PrivateRoute><AppLayout><CSVManager /></AppLayout></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><AppLayout><SettingsPage /></AppLayout></PrivateRoute>} />
        <Route path="/users" element={<PrivateRoute><AppLayout><UsersPage /></AppLayout></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
