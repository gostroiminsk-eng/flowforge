import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Play, Trash2, Clock } from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

interface WorkflowItem { id: string; name: string; description?: string; status: string; createdAt: string; updatedAt: string; tags: string[]; }

export default function WorkflowListPage() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { token, hasPermission } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => { loadWorkflows(); }, []);

  const loadWorkflows = async () => {
    try {
      const res = await fetch(`${API}/api/workflows`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data.data || []);
      }
    } catch (err) { console.error(err); }
    setIsLoading(false);
  };

  const createWorkflow = async () => {
    try {
      const res = await fetch(`${API}/api/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: 'New Workflow' })
      });
      if (res.ok) {
        const wf = await res.json();
        navigate(`/workflow/${wf.id}`);
      }
    } catch (err) { console.error(err); }
  };

  const deleteWorkflow = async (id: string) => {
    if (!confirm('Delete this workflow?')) return;
    await fetch(`${API}/api/workflows/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    setWorkflows(prev => prev.filter(w => w.id !== id));
  };

  const statusColors: Record<string, string> = { draft: 'bg-dark-600 text-dark-300', active: 'bg-green-500/20 text-green-400', inactive: 'bg-dark-600 text-dark-400' };
  const filtered = workflows.filter(w => w.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-dark-100">Workflows</h1>
            <p className="text-sm text-dark-400 mt-1">{workflows.length} workflows</p>
          </div>
          {hasPermission('workflow', 'create') && (
            <button onClick={createWorkflow} className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-medium transition-colors">
              <Plus size={16} /> New Workflow
            </button>
          )}
        </div>
        <input type="text" placeholder="Search workflows..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-dark-800 border border-dark-600 rounded-lg px-4 py-2 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500 mb-4" />
        {isLoading ? (
          <div className="text-center py-12 text-dark-400">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-dark-400 mb-4">No workflows yet</p>
            <button onClick={createWorkflow} className="text-primary-400 hover:text-primary-300 text-sm">Create your first workflow</button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(wf => (
              <div key={wf.id} className="bg-dark-900 border border-dark-700 rounded-lg p-4 hover:border-dark-600 transition-colors cursor-pointer" onClick={() => navigate(`/workflow/${wf.id}`)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-dark-100">{wf.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[wf.status] || ''}`}>{wf.status}</span>
                      </div>
                      {wf.description && <p className="text-xs text-dark-400 mt-1">{wf.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-dark-400">
                    <button onClick={(e) => { e.stopPropagation(); navigate(`/workflow/${wf.id}`); }} className="p-1.5 hover:text-green-400 hover:bg-dark-800 rounded-md transition-colors" title="Edit"><Play size={14} /></button>
                    {hasPermission('workflow', 'delete') && (
                      <button onClick={(e) => { e.stopPropagation(); deleteWorkflow(wf.id); }} className="p-1.5 hover:text-red-400 hover:bg-dark-800 rounded-md transition-colors" title="Delete"><Trash2 size={14} /></button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-2 text-xs text-dark-500">
                  <Clock size={12} />
                  <span>Updated {new Date(wf.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
