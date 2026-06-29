import React from 'react';
import { Workflow, Settings, LogOut, Bell, User } from 'lucide-react';
import { useAuthStore } from '../../stores/auth';
import { useNavigate } from 'react-router-dom';

export default function Header() {
  const { user, logout, roles, isAdmin } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabel = isAdmin() ? 'Admin' : roles.length > 0 ? roles[0].charAt(0).toUpperCase() + roles[0].slice(1) : 'User';
  const roleColor = isAdmin() ? 'bg-red-500/20 text-red-400' : 'bg-primary-500/20 text-primary-400';

  return (
    <header className="h-12 bg-dark-900 border-b border-dark-700 flex items-center px-4">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
          <Workflow size={16} className="text-white" />
        </div>
        <span className="font-bold text-dark-100">FlowForge</span>
      </div>
      <div className="flex-1" />
      <div className="flex items-center gap-2">
        <button className="p-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-md transition-colors">
          <Bell size={16} />
        </button>
        <button onClick={() => navigate('/settings')} className="p-1.5 text-dark-400 hover:text-dark-200 hover:bg-dark-800 rounded-md transition-colors">
          <Settings size={16} />
        </button>
        <div className="w-px h-5 bg-dark-700" />
        <div className="flex items-center gap-2 px-2">
          <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center">
            <User size={12} className="text-primary-400" />
          </div>
          <span className="text-xs text-dark-300">{user?.firstName || user?.email}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${roleColor}`}>{roleLabel}</span>
        </div>
        <button onClick={handleLogout} className="p-1.5 text-dark-400 hover:text-red-400 hover:bg-dark-800 rounded-md transition-colors">
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
