import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock, CheckCircle, XCircle, Loader2, Ban, Eye, Trash2, RefreshCw,
  RotateCcw, X, ChevronRight, Activity, Zap, AlertTriangle, BarChart3, Copy
} from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

interface Execution {
  id: string;
  workflow_id: string;
  workflow_name: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  duration: number | null;
  error_message: string | null;
  created_by: string;
  trigger_data: any;
}

interface ExecutionDetail extends Execution {
  data: any;
  nodes: {
    id: string;
    node_name: string;
    node_type: string;
    status: string;
    started_at: string;
    finished_at: string | null;
    input_data: any;
    output_data: any;
    error: any;
  }[];
}

interface ExecutionStats {
  total: number;
  success: number;
  error: number;
  running: number;
  successRate: number;
  avgDuration: number | null;
}

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [stats, setStats] = useState<ExecutionStats | null>(null);
  const [selectedExecution, setSelectedExecution] = useState<ExecutionDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [expandedNode, setExpandedNode] = useState<string | null>(null);
  const { token, hasPermission } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => { loadExecutions(); loadStats(); }, [filter]);

  const loadExecutions = async () => {
    setIsLoading(true);
    try {
      const statusParam = filter === 'all' ? undefined : filter;
      const input = JSON.stringify({ limit: 50, offset: 0, status: statusParam });
      const res = await fetch(`${API}/trpc/execution.list?input=${encodeURIComponent(input)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExecutions(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
    setIsLoading(false);
  };

  const loadStats = async () => {
    try {
      const res = await fetch(`${API}/trpc/execution.stats`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setStats(data.result?.data?.json || data.result?.data);
      }
    } catch (err) { console.error(err); }
  };

  const viewExecution = async (id: string) => {
    try {
      const res = await fetch(`${API}/trpc/execution.getById?input=${encodeURIComponent(JSON.stringify({ id }))}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedExecution(data.result?.data?.json || data.result?.data);
      }
    } catch (err) { console.error(err); }
  };

  const retryExecution = async (exec: Execution) => {
    try {
      const res = await fetch(`${API}/trpc/execution.retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: exec.id })
      });
      if (res.ok) {
        const data = await res.json();
        const result = data.result?.data?.json || data.result?.data;
        navigate(`/workflow/${result.workflowId}`);
      }
    } catch (err) { console.error(err); }
  };

  const deleteExecution = async (id: string) => {
    if (!confirm('Delete this execution?')) return;
    try {
      await fetch(`${API}/trpc/execution.delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      setExecutions(prev => prev.filter(e => e.id !== id));
      if (selectedExecution?.id === id) setSelectedExecution(null);
      loadStats();
    } catch (err) { console.error(err); }
  };

  const deleteAll = async () => {
    if (!confirm('Delete ALL executions? This cannot be undone.')) return;
    try {
      await fetch(`${API}/trpc/execution.deleteAll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
      });
      setExecutions([]);
      setSelectedExecution(null);
      loadStats();
    } catch (err) { console.error(err); }
  };

  const copyId = (id: string) => navigator.clipboard.writeText(id);

  const statusConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
    queued: { icon: Clock, color: 'text-dark-400', bg: 'bg-dark-600', label: 'Queued' },
    running: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Running' },
    success: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', label: 'Success' },
    error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20', label: 'Error' },
    cancelled: { icon: Ban, color: 'text-dark-500', bg: 'bg-dark-600', label: 'Cancelled' }
  };

  const filters = ['all', 'success', 'error', 'running', 'queued', 'cancelled'];

  const formatDuration = (ms: number | null) => {
    if (ms === null) return '-';
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main list */}
      <div className={`${selectedExecution ? 'w-1/2 border-r border-dark-700' : 'w-full'} flex flex-col overflow-hidden transition-all`}>
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-bold text-dark-100">Execution History</h1>
              <p className="text-sm text-dark-400 mt-1">Track and debug workflow runs</p>
            </div>
            <div className="flex items-center gap-2">
              {hasPermission('execution', 'delete') && executions.length > 0 && (
                <button onClick={deleteAll} className="flex items-center gap-1 px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-xs transition-colors">
                  <Trash2 size={12} /> Clear All
                </button>
              )}
              <button onClick={() => { loadExecutions(); loadStats(); }} className="flex items-center gap-2 px-3 py-1.5 bg-dark-800 hover:bg-dark-700 border border-dark-600 text-dark-200 rounded-lg text-sm transition-colors">
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>

          {/* Stats cards */}
          {stats && (
            <div className="grid grid-cols-5 gap-3 mb-4">
              <div className="bg-dark-900 border border-dark-700 rounded-lg p-3">
                <div className="text-xs text-dark-400 mb-1">Total</div>
                <div className="text-lg font-bold text-dark-100">{stats.total}</div>
              </div>
              <div className="bg-dark-900 border border-dark-700 rounded-lg p-3">
                <div className="text-xs text-dark-400 mb-1 flex items-center gap-1"><CheckCircle size={10} /> Success</div>
                <div className="text-lg font-bold text-green-400">{stats.success}</div>
              </div>
              <div className="bg-dark-900 border border-dark-700 rounded-lg p-3">
                <div className="text-xs text-dark-400 mb-1 flex items-center gap-1"><XCircle size={10} /> Errors</div>
                <div className="text-lg font-bold text-red-400">{stats.error}</div>
              </div>
              <div className="bg-dark-900 border border-dark-700 rounded-lg p-3">
                <div className="text-xs text-dark-400 mb-1 flex items-center gap-1"><Zap size={10} /> Success Rate</div>
                <div className="text-lg font-bold text-primary-400">{stats.successRate}%</div>
              </div>
              <div className="bg-dark-900 border border-dark-700 rounded-lg p-3">
                <div className="text-xs text-dark-400 mb-1 flex items-center gap-1"><Activity size={10} /> Avg Duration</div>
                <div className="text-lg font-bold text-dark-100">{formatDuration(stats.avgDuration)}</div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            {filters.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  filter === f ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-400 hover:text-dark-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
                {f === 'error' && stats && stats.error > 0 && <span className="ml-1 text-red-300">({stats.error})</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {isLoading ? (
            <div className="text-center py-12 text-dark-400">Loading...</div>
          ) : executions.length === 0 ? (
            <div className="text-center py-12">
              <BarChart3 size={48} className="mx-auto mb-4 text-dark-600" />
              <p className="text-dark-400 mb-2">No executions yet</p>
              <p className="text-dark-500 text-sm">Run a workflow to see execution history</p>
            </div>
          ) : (
            <div className="space-y-2">
              {executions.map(exec => {
                const cfg = statusConfig[exec.status] || statusConfig.queued;
                const StatusIcon = cfg.icon;
                const isSelected = selectedExecution?.id === exec.id;
                return (
                  <div
                    key={exec.id}
                    onClick={() => viewExecution(exec.id)}
                    className={`bg-dark-900 border rounded-lg p-4 cursor-pointer transition-all hover:border-dark-500 ${
                      isSelected ? 'border-primary-500 bg-dark-800' : 'border-dark-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <StatusIcon size={18} className={`${cfg.color} ${exec.status === 'running' ? 'animate-spin' : ''}`} />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-dark-100">{exec.workflow_name}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-dark-400">
                            <span>{new Date(exec.started_at).toLocaleString()}</span>
                            {exec.duration != null && <span>{formatDuration(exec.duration)}</span>}
                            {exec.trigger_data?.source && (
                              <span className="px-1.5 py-0.5 bg-dark-800 rounded text-dark-500">{exec.trigger_data.source}</span>
                            )}
                          </div>
                          {exec.error_message && (
                            <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                              <AlertTriangle size={10} /> {exec.error_message}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        <button onClick={() => copyId(exec.id)} className="p-1.5 hover:text-dark-200 hover:bg-dark-800 rounded-md text-dark-500" title="Copy ID">
                          <Copy size={12} />
                        </button>
                        <button onClick={() => retryExecution(exec)} className="p-1.5 hover:text-primary-400 hover:bg-dark-800 rounded-md text-dark-500" title="Retry">
                          <RotateCcw size={12} />
                        </button>
                        {hasPermission('execution', 'delete') && (
                          <button onClick={() => deleteExecution(exec.id)} className="p-1.5 hover:text-red-400 hover:bg-dark-800 rounded-md text-dark-500" title="Delete">
                            <Trash2 size={12} />
                          </button>
                        )}
                        <ChevronRight size={14} className="text-dark-600 ml-1" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selectedExecution && (
        <div className="w-1/2 flex flex-col overflow-hidden bg-dark-950">
          <div className="p-4 border-b border-dark-700 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-dark-100">{selectedExecution.workflow_name}</h2>
              <p className="text-xs text-dark-400 mt-0.5">{selectedExecution.id.slice(0, 12)}...</p>
            </div>
            <button onClick={() => setSelectedExecution(null)} className="text-dark-400 hover:text-dark-200">
              <X size={16} />
            </button>
          </div>

          <div className="p-4 border-b border-dark-700 space-y-2">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-dark-500">Status</span>
                <div className={`font-medium ${statusConfig[selectedExecution.status]?.color || 'text-dark-300'}`}>
                  {statusConfig[selectedExecution.status]?.label || selectedExecution.status}
                </div>
              </div>
              <div>
                <span className="text-dark-500">Duration</span>
                <div className="font-medium text-dark-200">{formatDuration(selectedExecution.duration)}</div>
              </div>
              <div>
                <span className="text-dark-500">Started</span>
                <div className="font-medium text-dark-200">{new Date(selectedExecution.started_at).toLocaleString()}</div>
              </div>
              <div>
                <span className="text-dark-500">Trigger</span>
                <div className="font-medium text-dark-200">{selectedExecution.trigger_data?.source || 'manual'}</div>
              </div>
            </div>
            {selectedExecution.error_message && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-md p-2 text-xs text-red-400">
                {selectedExecution.error_message}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="text-xs font-medium text-dark-400 uppercase tracking-wider mb-3">Node Execution ({selectedExecution.nodes.length})</h3>
            <div className="space-y-2">
              {selectedExecution.nodes.map((node, i) => {
                const nCfg = statusConfig[node.status] || statusConfig.queued;
                const NIcon = nCfg.icon;
                const isExpanded = expandedNode === node.id;
                return (
                  <div key={node.id} className="bg-dark-900 border border-dark-700 rounded-lg overflow-hidden">
                    <div
                      onClick={() => setExpandedNode(isExpanded ? null : node.id)}
                      className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-dark-800/50"
                    >
                      <NIcon size={14} className={`${nCfg.color} ${node.status === 'running' ? 'animate-spin' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-dark-200 truncate">{node.node_name}</div>
                        <div className="text-xs text-dark-500">{node.node_type}</div>
                      </div>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${nCfg.bg} ${nCfg.color}`}>{nCfg.label}</span>
                      <ChevronRight size={12} className={`text-dark-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                    {isExpanded && (
                      <div className="px-3 pb-3 space-y-2 border-t border-dark-800">
                        {node.input_data && (
                          <div className="mt-2">
                            <div className="flex items-center gap-1 mb-1">
                              <span className="text-xs font-medium text-dark-400">Input</span>
                              <button onClick={() => copyId(JSON.stringify(node.input_data, null, 2))} className="text-dark-500 hover:text-dark-300">
                                <Copy size={10} />
                              </button>
                            </div>
                            <pre className="bg-dark-800 rounded-md p-2 text-xs text-dark-300 overflow-x-auto max-h-40 overflow-y-auto font-mono">
                              {JSON.stringify(node.input_data, null, 2)}
                            </pre>
                          </div>
                        )}
                        {node.output_data && (
                          <div>
                            <div className="flex items-center gap-1 mb-1">
                              <span className="text-xs font-medium text-dark-400">Output</span>
                              <button onClick={() => copyId(JSON.stringify(node.output_data, null, 2))} className="text-dark-500 hover:text-dark-300">
                                <Copy size={10} />
                              </button>
                            </div>
                            <pre className="bg-dark-800 rounded-md p-2 text-xs text-dark-300 overflow-x-auto max-h-40 overflow-y-auto font-mono">
                              {JSON.stringify(node.output_data, null, 2)}
                            </pre>
                          </div>
                        )}
                        {node.error && (
                          <div className="bg-red-500/10 border border-red-500/20 rounded-md p-2 text-xs text-red-400">
                            {JSON.stringify(node.error, null, 2)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
