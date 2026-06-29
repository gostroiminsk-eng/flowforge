import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Star, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

interface Environment {
  id: string;
  name: string;
  type: string;
  color: string | null;
  is_default: number;
}

interface EnvVariable {
  id: string;
  key: string;
  value: string;
  secret: number;
}

export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [selectedEnv, setSelectedEnv] = useState<string | null>(null);
  const [variables, setVariables] = useState<EnvVariable[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('dev');
  const [newColor, setNewColor] = useState('#3b82f6');
  const [varKey, setVarKey] = useState('');
  const [varValue, setVarValue] = useState('');
  const [varSecret, setVarSecret] = useState(false);
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});
  const { token } = useAuthStore();

  useEffect(() => { loadEnvironments(); }, []);
  useEffect(() => { if (selectedEnv) loadVariables(selectedEnv); }, [selectedEnv]);

  const loadEnvironments = async () => {
    try {
      const res = await fetch(`${API}/trpc/environment.list`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setEnvironments(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
  };

  const loadVariables = async (envId: string) => {
    try {
      const res = await fetch(`${API}/trpc/environment.listVariables?input=${encodeURIComponent(JSON.stringify({ environmentId: envId }))}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVariables(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
  };

  const createEnvironment = async () => {
    if (!newName) return;
    try {
      const res = await fetch(`${API}/trpc/environment.create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newName, type: newType, color: newColor })
      });
      if (res.ok) {
        setShowCreate(false);
        setNewName('');
        loadEnvironments();
      }
    } catch (err) { console.error(err); }
  };

  const deleteEnvironment = async (id: string) => {
    if (!confirm('Delete this environment and all its variables?')) return;
    try {
      await fetch(`${API}/trpc/environment.delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      if (selectedEnv === id) setSelectedEnv(null);
      loadEnvironments();
    } catch (err) { console.error(err); }
  };

  const setVariable = async () => {
    if (!selectedEnv || !varKey) return;
    try {
      await fetch(`${API}/trpc/environment.setVariable`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ environmentId: selectedEnv, key: varKey, value: varValue, secret: varSecret })
      });
      setVarKey('');
      setVarValue('');
      setVarSecret(false);
      loadVariables(selectedEnv);
    } catch (err) { console.error(err); }
  };

  const deleteVariable = async (id: string) => {
    if (!confirm('Delete this variable?')) return;
    try {
      await fetch(`${API}/trpc/environment.deleteVariable`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      if (selectedEnv) loadVariables(selectedEnv);
    } catch (err) { console.error(err); }
  };

  const typeColors: Record<string, string> = {
    dev: 'bg-green-500/20 text-green-400',
    stage: 'bg-amber-500/20 text-amber-400',
    prod: 'bg-red-500/20 text-red-400'
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left: Environments list */}
      <div className="w-80 border-r border-dark-700 flex flex-col">
        <div className="p-4 border-b border-dark-700 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-dark-200">Environments</h2>
          <button onClick={() => setShowCreate(true)} className="p-1.5 hover:bg-dark-800 rounded-md text-dark-400 hover:text-dark-200">
            <Plus size={16} />
          </button>
        </div>

        {showCreate && (
          <div className="p-3 border-b border-dark-700 space-y-2">
            <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Name" className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500" />
            <div className="flex gap-2">
              <select value={newType} onChange={e => setNewType(e.target.value)} className="flex-1 bg-dark-800 border border-dark-600 rounded-md px-2 py-1.5 text-sm text-dark-100">
                <option value="dev">Dev</option>
                <option value="stage">Stage</option>
                <option value="prod">Prod</option>
              </select>
              <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)} className="w-8 h-8 rounded border-0 cursor-pointer" />
            </div>
            <div className="flex gap-2">
              <button onClick={createEnvironment} className="flex-1 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-xs font-medium">Create</button>
              <button onClick={() => { setShowCreate(false); setNewName(''); }} className="px-3 py-1.5 bg-dark-800 hover:bg-dark-700 text-dark-200 rounded-md text-xs">Cancel</button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {environments.map(env => (
            <div
              key={env.id}
              onClick={() => setSelectedEnv(env.id)}
              className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-dark-800 transition-colors ${selectedEnv === env.id ? 'bg-dark-800' : 'hover:bg-dark-800/50'}`}
            >
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: env.color || '#6b7280' }} />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-dark-100 truncate">{env.name}</div>
                <div className="text-xs text-dark-400">{env.type}</div>
              </div>
              {env.is_default === 1 && <Star size={12} className="text-primary-400" />}
              <button onClick={e => { e.stopPropagation(); deleteEnvironment(env.id); }} className="p-1 hover:text-red-400 text-dark-500 rounded opacity-0 group-hover:opacity-100">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          {environments.length === 0 && (
            <div className="p-4 text-center text-dark-400 text-sm">No environments yet</div>
          )}
        </div>
      </div>

      {/* Right: Variables */}
      <div className="flex-1 flex flex-col">
        {selectedEnv ? (
          <>
            <div className="p-4 border-b border-dark-700">
              <h3 className="text-sm font-semibold text-dark-200 mb-3">Environment Variables</h3>
              <div className="flex gap-2">
                <input type="text" value={varKey} onChange={e => setVarKey(e.target.value)} placeholder="KEY" className="w-40 bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 font-mono placeholder-dark-400 focus:outline-none focus:border-primary-500" />
                <input type={varSecret ? 'password' : 'text'} value={varValue} onChange={e => setVarValue(e.target.value)} placeholder="value" className="flex-1 bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 font-mono placeholder-dark-400 focus:outline-none focus:border-primary-500" />
                <button onClick={() => setVarSecret(!varSecret)} className={`px-2 rounded-md ${varSecret ? 'bg-amber-500/20 text-amber-400' : 'bg-dark-800 text-dark-400'}`} title="Secret">
                  {varSecret ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button onClick={setVariable} className="px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-md text-sm font-medium">Add</button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {variables.length === 0 ? (
                <div className="p-8 text-center text-dark-400 text-sm">No variables configured</div>
              ) : (
                <div className="divide-y divide-dark-800">
                  {variables.map(v => (
                    <div key={v.id} className="flex items-center gap-3 px-4 py-2 hover:bg-dark-800/50">
                      <span className="text-sm font-mono text-primary-400 w-40 truncate">{v.key}</span>
                      <span className="flex-1 text-sm font-mono text-dark-300 truncate">
                        {v.secret && !showValues[v.id] ? '••••••••' : v.value}
                      </span>
                      {v.secret === 1 && (
                        <button onClick={() => setShowValues(prev => ({ ...prev, [v.id]: !prev[v.id] }))} className="text-dark-500 hover:text-dark-300">
                          {showValues[v.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      )}
                      <button onClick={() => deleteVariable(v.id)} className="text-dark-500 hover:text-red-400">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-dark-400 text-sm">
            Select an environment to manage variables
          </div>
        )}
      </div>
    </div>
  );
}
