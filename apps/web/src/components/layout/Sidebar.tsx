import React from 'react';
import { NavLink } from 'react-router-dom';
import { Workflow, Play, Key, LayoutTemplate, Globe, Settings, Zap, FileSpreadsheet, Users } from 'lucide-react';
import { useAuthStore } from '../../stores/auth';

interface SidebarLink {
  to: string;
  icon: any;
  label: string;
  adminOnly?: boolean;
}

const allLinks: SidebarLink[] = [
  { to: '/', icon: Workflow, label: 'Workflows' },
  { to: '/executions', icon: Play, label: 'Executions' },
  { to: '/credentials', icon: Key, label: 'Credentials' },
  { to: '/templates', icon: LayoutTemplate, label: 'Templates' },
  { to: '/environments', icon: Globe, label: 'Environments', adminOnly: true },
  { to: '/csv', icon: FileSpreadsheet, label: 'CSV Import/Export' },
  { to: '/users', icon: Users, label: 'Users & Roles', adminOnly: true },
  { to: '/settings', icon: Settings, label: 'Settings' }
];

export default function Sidebar() {
  const { isAdmin, hasPermission } = useAuthStore();

  const links = allLinks.filter(link => {
    if (link.adminOnly) return isAdmin();
    return true;
  });

  return (
    <aside className="w-56 bg-dark-900 border-r border-dark-700 h-full">
      <nav className="p-2 space-y-1">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive ? 'bg-primary-600/20 text-primary-400' : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
              }`
            }
          >
            <link.icon size={16} />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
