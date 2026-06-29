import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Shield, User, Users as UsersIcon, Check, X, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

interface UserItem {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isActive: number;
  createdAt: string;
  roles: { id: string; name: string; description: string }[];
}

interface Role {
  id: string;
  name: string;
  description: string;
  is_system: number;
  permissions?: { id: string; resource: string; action: string }[];
}

interface Permission {
  id: string;
  resource: string;
  action: string;
  description: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [tab, setTab] = useState<'users' | 'roles'>('users');
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newUserRoles, setNewUserRoles] = useState<string[]>([]);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState<Record<string, boolean>>({});
  const { token } = useAuthStore();

  useEffect(() => { loadUsers(); loadRoles(); loadPermissions(); }, []);

  const loadUsers = async () => {
    try {
      const res = await fetch(`${API}/trpc/rbac.listUsers`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
  };

  const loadRoles = async () => {
    try {
      const res = await fetch(`${API}/trpc/rbac.listRoles`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setRoles(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
  };

  const loadPermissions = async () => {
    try {
      const res = await fetch(`${API}/trpc/rbac.listPermissions`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setPermissions(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
  };

  const createUser = async () => {
    if (!newEmail || !newPassword) return;
    try {
      const res = await fetch(`${API}/trpc/rbac.createUser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ email: newEmail, password: newPassword, firstName: newFirstName || undefined, lastName: newLastName || undefined, roleIds: newUserRoles })
      });
      if (res.ok) {
        setShowCreateUser(false);
        setNewEmail(''); setNewPassword(''); setNewFirstName(''); setNewLastName(''); setNewUserRoles([]);
        loadUsers();
      }
    } catch (err) { console.error(err); }
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Delete this user?')) return;
    try {
      await fetch(`${API}/trpc/rbac.deleteUser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      loadUsers();
    } catch (err) { console.error(err); }
  };

  const toggleUserActive = async (user: UserItem) => {
    try {
      await fetch(`${API}/trpc/rbac.updateUser`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: user.id, isActive: !user.isActive })
      });
      loadUsers();
    } catch (err) { console.error(err); }
  };

  const assignRole = async (userId: string, roleId: string) => {
    try {
      await fetch(`${API}/trpc/rbac.assignRole`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ userId, roleId })
      });
      loadUsers();
    } catch (err) { console.error(err); }
  };

  const removeRole = async (userId: string, roleId: string) => {
    try {
      await fetch(`${API}/trpc/rbac.removeRole`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ userId, roleId })
      });
      loadUsers();
    } catch (err) { console.error(err); }
  };

  const createRole = async () => {
    if (!newRoleName) return;
    try {
      const res = await fetch(`${API}/trpc/rbac.createRole`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newRoleName, description: newRoleDesc || undefined, permissionIds: newRolePerms })
      });
      if (res.ok) {
        setShowCreateRole(false);
        setNewRoleName(''); setNewRoleDesc(''); setNewRolePerms([]);
        loadRoles();
      }
    } catch (err) { console.error(err); }
  };

  const deleteRole = async (id: string) => {
    if (!confirm('Delete this role?')) return;
    try {
      await fetch(`${API}/trpc/rbac.deleteRole`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      loadRoles();
    } catch (err) { console.error(err); }
  };

  const roleColors: Record<string, string> = {
    admin: 'bg-red-500/20 text-red-400',
    editor: 'bg-blue-500/20 text-blue-400',
    viewer: 'bg-green-500/20 text-green-400'
  };

  const groupedPerms = permissions.reduce((acc, p) => {
    if (!acc[p.resource]) acc[p.resource] = [];
    acc[p.resource].push(p);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-dark-100">Users & Roles</h1>
            <p className="text-sm text-dark-400 mt-1">{users.length} users · {roles.length} roles</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          <button onClick={() => setTab('users')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'users' ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-400 hover:text-dark-200'}`}>
            <UsersIcon size={14} className="inline mr-1" /> Users
          </button>
          <button onClick={() => setTab('roles')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'roles' ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-400 hover:text-dark-200'}`}>
            <Shield size={14} className="inline mr-1" /> Roles
          </button>
        </div>

        {tab === 'users' && (
          <>
            <div className="flex justify-end mb-4">
              <button onClick={() => setShowCreateUser(true)} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium">
                <Plus size={16} /> Add User
              </button>
            </div>

            {showCreateUser && (
              <div className="bg-dark-900 border border-dark-700 rounded-xl p-6 mb-6">
                <h3 className="text-sm font-semibold text-dark-200 mb-4">Create User</h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">Email *</label>
                    <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500" />
                  </div>
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">Password *</label>
                    <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500" />
                  </div>
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">First Name</label>
                    <input type="text" value={newFirstName} onChange={e => setNewFirstName(e.target.value)} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500" />
                  </div>
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">Last Name</label>
                    <input type="text" value={newLastName} onChange={e => setNewLastName(e.target.value)} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500" />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="text-xs text-dark-400 mb-1 block">Roles</label>
                  <div className="flex gap-2 flex-wrap">
                    {roles.map(r => (
                      <button key={r.id} onClick={() => setNewUserRoles(prev => prev.includes(r.id) ? prev.filter(x => x !== r.id) : [...prev, r.id])} className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${newUserRoles.includes(r.id) ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-400 hover:text-dark-200'}`}>
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={createUser} className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-sm font-medium">Create</button>
                  <button onClick={() => setShowCreateUser(false)} className="px-4 py-2 bg-dark-800 hover:bg-dark-700 text-dark-200 rounded-md text-sm">Cancel</button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {users.map(user => (
                <div key={user.id} className="bg-dark-900 border border-dark-700 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-dark-800 flex items-center justify-center">
                        <User size={18} className="text-dark-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-dark-100">{user.email}</span>
                          {!user.isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-dark-600 text-dark-400">Disabled</span>}
                        </div>
                        <p className="text-xs text-dark-400">{user.firstName} {user.lastName} · {new Date(user.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleUserActive(user)} className={`p-1.5 rounded-md text-xs ${user.isActive ? 'hover:bg-dark-800 text-dark-400' : 'hover:bg-green-500/20 text-green-400'}`} title={user.isActive ? 'Disable' : 'Enable'}>
                        {user.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button onClick={() => deleteUser(user.id)} className="p-1.5 hover:text-red-400 hover:bg-dark-800 rounded-md text-dark-400">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    {user.roles.map(r => (
                      <span key={r.id} className={`text-xs px-2 py-0.5 rounded-full ${roleColors[r.name] || 'bg-dark-600 text-dark-300'}`}>
                        {r.name}
                        <button onClick={() => removeRole(user.id, r.id)} className="ml-1 hover:text-white">×</button>
                      </span>
                    ))}
                    {roles.filter(r => !user.roles.find(ur => ur.id === r.id)).map(r => (
                      <button key={r.id} onClick={() => assignRole(user.id, r.id)} className="text-xs px-2 py-0.5 rounded-full bg-dark-800 text-dark-500 hover:text-dark-300 border border-dashed border-dark-600">
                        + {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'roles' && (
          <>
            <div className="flex justify-end mb-4">
              <button onClick={() => setShowCreateRole(true)} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium">
                <Plus size={16} /> Add Role
              </button>
            </div>

            {showCreateRole && (
              <div className="bg-dark-900 border border-dark-700 rounded-xl p-6 mb-6">
                <h3 className="text-sm font-semibold text-dark-200 mb-4">Create Role</h3>
                <div className="space-y-3 mb-4">
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">Name *</label>
                    <input type="text" value={newRoleName} onChange={e => setNewRoleName(e.target.value)} placeholder="e.g. deployer" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500" />
                  </div>
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">Description</label>
                    <input type="text" value={newRoleDesc} onChange={e => setNewRoleDesc(e.target.value)} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500" />
                  </div>
                  <div>
                    <label className="text-xs text-dark-400 mb-1 block">Permissions</label>
                    {Object.entries(groupedPerms).map(([resource, perms]) => (
                      <div key={resource} className="mb-2">
                        <div className="text-xs font-medium text-dark-300 mb-1 capitalize">{resource}</div>
                        <div className="flex gap-1 flex-wrap">
                          {perms.map(p => (
                            <button key={p.id} onClick={() => setNewRolePerms(prev => prev.includes(p.id) ? prev.filter(x => x !== p.id) : [...prev, p.id])} className={`px-2 py-0.5 rounded text-xs transition-colors ${newRolePerms.includes(p.id) ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-400 hover:text-dark-200'}`}>
                              {p.action}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={createRole} className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-sm font-medium">Create</button>
                  <button onClick={() => setShowCreateRole(false)} className="px-4 py-2 bg-dark-800 hover:bg-dark-700 text-dark-200 rounded-md text-sm">Cancel</button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {roles.map(role => (
                <div key={role.id} className="bg-dark-900 border border-dark-700 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Shield size={18} className="text-primary-400" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-dark-100">{role.name}</span>
                          {role.is_system === 1 && <span className="text-xs px-2 py-0.5 rounded-full bg-dark-600 text-dark-400">System</span>}
                        </div>
                        <p className="text-xs text-dark-400">{role.description}</p>
                      </div>
                    </div>
                    {!role.is_system && (
                      <button onClick={() => deleteRole(role.id)} className="p-1.5 hover:text-red-400 hover:bg-dark-800 rounded-md text-dark-400">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
