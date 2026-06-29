import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Key, Shield, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

interface Credential {
  id: string;
  name: string;
  type: string;
  shared: number;
  createdAt: string;
}

interface CredentialType {
  name: string;
  displayName: string;
  properties: string[];
}

export default function CredentialsPage() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [credTypes, setCredTypes] = useState<CredentialType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('');
  const [newData, setNewData] = useState<Record<string, string>>({});
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});
  const { token } = useAuthStore();

  useEffect(() => { loadCredentials(); loadTypes(); }, []);

  const loadCredentials = async () => {
    try {
      const res = await fetch(`${API}/trpc/credential.list`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCredentials(data.result?.data?.json || []);
      }
    } catch (err) { console.error(err); }
    setIsLoading(false);
  };

  const loadTypes = async () => {
    try {
      const res = await fetch(`${API}/trpc/credential.getCredentialTypes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCredTypes(data.result?.data?.json || []);
      }
    } catch (err) { console.error(err); }
  };

  const createCredential = async () => {
    if (!newName || !newType) return;
    try {
      const res = await fetch(`${API}/trpc/credential.create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newName, type: newType, data: newData })
      });
      if (res.ok) {
        setShowCreate(false);
        setNewName('');
        setNewType('');
        setNewData({});
        loadCredentials();
      }
    } catch (err) { console.error(err); }
  };

  const deleteCredential = async (id: string) => {
    if (!confirm('Delete this credential?')) return;
    try {
      await fetch(`${API}/trpc/credential.delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      setCredentials(prev => prev.filter(c => c.id !== id));
    } catch (err) { console.error(err); }
  };

  const selectedType = credTypes.find(t => t.name === newType);

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-dark-100">Credentials</h1>
            <p className="text-sm text-dark-400 mt-1">Secure storage for API keys and secrets</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium transition-colors">
            <Plus size={16} /> New Credential
          </button>
        </div>

        {showCreate && (
          <div className="bg-dark-900 border border-dark-700 rounded-xl p-6 mb-6">
            <h3 className="text-sm font-semibold text-dark-200 mb-4">Create Credential</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Name</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="My API Key" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Type</label>
                <select value={newType} onChange={e => { setNewType(e.target.value); setNewData({}); }} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 focus:outline-none focus:border-primary-500">
                  <option value="">Select type...</option>
                  {credTypes.map(t => (
                    <option key={t.name} value={t.name}>{t.displayName}</option>
                  ))}
                </select>
              </div>
              {selectedType && selectedType.properties.map(prop => (
                <div key={prop}>
                  <label className="text-xs text-dark-400 mb-1 block">{prop}</label>
                  <input type={prop.includes('secret') || prop.includes('password') || prop.includes('apiKey') ? 'password' : 'text'} value={newData[prop] || ''} onChange={e => setNewData(prev => ({ ...prev, [prop]: e.target.value }))} placeholder={prop} className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <button onClick={createCredential} className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-sm font-medium transition-colors">Create</button>
                <button onClick={() => { setShowCreate(false); setNewName(''); setNewType(''); setNewData({}); }} className="px-4 py-2 bg-dark-800 hover:bg-dark-700 text-dark-200 rounded-md text-sm transition-colors">Cancel</button>
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12 text-dark-400">Loading...</div>
        ) : credentials.length === 0 ? (
          <div className="text-center py-12">
            <Key size={48} className="mx-auto mb-4 text-dark-600" />
            <p className="text-dark-400 mb-4">No credentials yet</p>
            <button onClick={() => setShowCreate(true)} className="text-primary-400 hover:text-primary-300 text-sm">Add your first credential</button>
          </div>
        ) : (
          <div className="space-y-2">
            {credentials.map(cred => (
              <div key={cred.id} className="bg-dark-900 border border-dark-700 rounded-lg p-4 hover:border-dark-600 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-dark-800 flex items-center justify-center">
                      <Shield size={18} className="text-primary-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-dark-100">{cred.name}</h3>
                      <p className="text-xs text-dark-400">{cred.type} · {new Date(cred.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => deleteCredential(cred.id)} className="p-1.5 hover:text-red-400 hover:bg-dark-800 rounded-md transition-colors" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
