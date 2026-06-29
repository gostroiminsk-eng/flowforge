import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';
import { Workflow, Eye, EyeOff } from 'lucide-react';

const API = 'http://localhost:3001';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const { setAuth, setRoles, setPermissions } = useAuthStore();
  const navigate = useNavigate();

  const fetchRolesAndPermissions = async (token: string) => {
    try {
      const [rolesRes, permsRes] = await Promise.all([
        fetch(`${API}/trpc/auth.me`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API}/trpc/rbac.getUserPermissions`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      // Fetch user roles via RBAC
      const userRes = await fetch(`${API}/trpc/rbac.listUsers`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (userRes.ok) {
        const userData = await userRes.json();
        const users = userData.result?.data?.json || userData.result?.data || [];
        // Find current user by email
        // For simplicity, fetch roles from the me endpoint
      }

      if (permsRes.ok) {
        const permsData = await permsRes.json();
        const perms = permsData.result?.data?.json || permsData.result?.data || [];
        setPermissions(perms.map((p: any) => `${p.resource}:${p.action}`));
      }
    } catch (err) {
      console.error('Failed to fetch roles/permissions:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const body = isRegister ? { email, password, firstName, lastName } : { email, password };
      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed');
      }
      const data = await res.json();
      setAuth(data.user, data.token);
      await fetchRolesAndPermissions(data.token);
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setAuth({ id: 'demo', email: 'demo@flowforge.io', firstName: 'Demo', lastName: 'User' }, 'demo-token');
    setRoles(['admin']);
    setPermissions(['workflow:create', 'workflow:read', 'workflow:update', 'workflow:delete', 'workflow:execute', 'execution:read', 'execution:delete', 'credential:create', 'credential:read', 'credential:update', 'credential:delete', 'environment:manage', 'user:manage', 'settings:manage']);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mx-auto mb-4">
            <Workflow size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-dark-100">FlowForge</h1>
          <p className="text-dark-400 mt-1">Workflow Automation Platform</p>
        </div>
        <form onSubmit={handleSubmit} className="bg-dark-900 border border-dark-700 rounded-xl p-6 space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2 text-sm text-red-400">{error}</div>
          )}
          {isRegister && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-dark-400 mb-1 block">First Name</label>
                <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Last Name</label>
                <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
              </div>
            </div>
          )}
          <div>
            <label className="text-xs text-dark-400 mb-1 block">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" required />
          </div>
          <div>
            <label className="text-xs text-dark-400 mb-1 block">Password</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 pr-10 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={isLoading} className="w-full py-2 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-600/50 text-white rounded-md text-sm font-medium transition-colors">
            {isLoading ? 'Loading...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-dark-700" /></div>
            <div className="relative flex justify-center text-xs"><span className="bg-dark-900 px-2 text-dark-500">or</span></div>
          </div>
          <button type="button" onClick={handleDemoLogin} className="w-full py-2 bg-dark-800 hover:bg-dark-700 border border-dark-600 text-dark-200 rounded-md text-sm transition-colors">
            Try Demo (No Account Needed)
          </button>
          <p className="text-center text-xs text-dark-500 mt-4">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button type="button" onClick={() => setIsRegister(!isRegister)} className="text-primary-400 hover:text-primary-300">
              {isRegister ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
