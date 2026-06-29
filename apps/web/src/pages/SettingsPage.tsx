import React, { useState } from 'react';
import { User, Lock, Save } from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

export default function SettingsPage() {
  const { user, token, setAuth } = useAuthStore();
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const updateProfile = async () => {
    try {
      const res = await fetch(`${API}/trpc/auth.updateProfile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ firstName, lastName })
      });
      if (res.ok) {
        const data = await res.json();
        const updated = data.result?.data?.json;
        if (updated && user) {
          setAuth({ ...user, firstName: updated.firstName, lastName: updated.lastName }, token!);
        }
        setMessage('Profile updated successfully');
        setIsError(false);
      } else {
        setMessage('Failed to update profile');
        setIsError(true);
      }
    } catch (err: any) {
      setMessage(err.message || 'Failed to update profile');
      setIsError(true);
    }
  };

  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match');
      setIsError(true);
      return;
    }
    if (newPassword.length < 6) {
      setMessage('Password must be at least 6 characters');
      setIsError(true);
      return;
    }
    try {
      const res = await fetch(`${API}/trpc/auth.changePassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      if (res.ok) {
        setMessage('Password changed successfully');
        setIsError(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const data = await res.json();
        setMessage(data.error?.message || 'Failed to change password');
        setIsError(true);
      }
    } catch (err: any) {
      setMessage(err.message || 'Failed to change password');
      setIsError(true);
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-dark-100 mb-6">Settings</h1>

        {message && (
          <div className={`mb-4 px-4 py-3 rounded-md text-sm ${isError ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-green-500/10 border border-green-500/20 text-green-400'}`}>
            {message}
          </div>
        )}

        <div className="bg-dark-900 border border-dark-700 rounded-xl p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <User size={18} className="text-primary-400" />
            <h2 className="text-sm font-semibold text-dark-200">Profile</h2>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Email</label>
              <input type="email" value={user?.email || ''} disabled className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-400 cursor-not-allowed" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-dark-400 mb-1 block">First Name</label>
                <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="John" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Last Name</label>
                <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Doe" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
              </div>
            </div>
            <button onClick={updateProfile} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-sm font-medium transition-colors">
              <Save size={14} /> Save Profile
            </button>
          </div>
        </div>

        <div className="bg-dark-900 border border-dark-700 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Lock size={18} className="text-primary-400" />
            <h2 className="text-sm font-semibold text-dark-200">Change Password</h2>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Current Password</label>
              <input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Enter current password" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1 block">New Password</label>
              <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1 block">Confirm New Password</label>
              <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
            </div>
            <button onClick={changePassword} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-sm font-medium transition-colors">
              <Lock size={14} /> Change Password
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
