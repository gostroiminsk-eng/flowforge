import React, { useEffect, useState } from 'react';
import { Clock, RotateCcw, Tag, X } from 'lucide-react';
import { useAuthStore } from '../../stores/auth';
import { useWorkflowStore } from '../../stores/workflow';

const API = 'http://localhost:3001';

interface WorkflowVersion {
  id: string;
  workflow_id: string;
  version: number;
  nodes: string;
  connections: string;
  changelog: string | null;
  published_at: string;
  published_by: string;
}

interface VersionPanelProps {
  onClose: () => void;
}

export default function VersionPanel({ onClose }: VersionPanelProps) {
  const [versions, setVersions] = useState<WorkflowVersion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [changelog, setChangelog] = useState('');
  const { token } = useAuthStore();
  const { workflowId, setNodes, setEdges } = useWorkflowStore();

  useEffect(() => { if (workflowId) loadVersions(); }, [workflowId]);

  const loadVersions = async () => {
    if (!workflowId) return;
    try {
      const res = await fetch(`${API}/trpc/workflow.getVersions?input=${encodeURIComponent(JSON.stringify({ id: workflowId }))}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVersions(data.result?.data?.json || data.result?.data || []);
      }
    } catch (err) { console.error(err); }
    setIsLoading(false);
  };

  const publishVersion = async () => {
    if (!workflowId) return;
    setPublishing(true);
    try {
      await fetch(`${API}/trpc/workflow.publishVersion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: workflowId, changelog: changelog || null })
      });
      setChangelog('');
      loadVersions();
    } catch (err) { console.error(err); }
    setPublishing(false);
  };

  const restoreVersion = async (version: WorkflowVersion) => {
    if (!confirm(`Restore to version ${version.version}? Current changes will be lost.`)) return;
    try {
      const nodes = JSON.parse(version.nodes || '[]');
      const connections = JSON.parse(version.connections || '[]');

      // Update workflow with version data
      await fetch(`${API}/trpc/workflow.update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: workflowId, nodes, connections })
      });

      // Also save via REST for the workflow store
      await fetch(`${API}/api/workflows/${workflowId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ nodes, connections })
      });

      setNodes(nodes);
      setEdges(connections.map((c: any) => ({
        id: `e-${c.source}-${c.target}`,
        source: c.source,
        target: c.target,
        sourceHandle: c.sourceHandle,
        targetHandle: c.targetHandle,
        animated: true,
        style: { stroke: '#3b82f6' }
      })));
    } catch (err) { console.error(err); }
  };

  return (
    <div className="w-80 bg-dark-900 border-l border-dark-700 h-full flex flex-col">
      <div className="p-3 border-b border-dark-700 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-dark-200">Version History</h3>
        <button onClick={onClose} className="text-dark-400 hover:text-dark-200">
          <X size={16} />
        </button>
      </div>

      <div className="p-3 border-b border-dark-700">
        <label className="text-xs text-dark-400 mb-1 block">Changelog (optional)</label>
        <input
          type="text"
          value={changelog}
          onChange={e => setChangelog(e.target.value)}
          placeholder="What changed..."
          className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500 mb-2"
        />
        <button
          onClick={publishVersion}
          disabled={publishing}
          className="w-full px-3 py-2 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-600/50 text-white rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2"
        >
          <Tag size={14} />
          {publishing ? 'Publishing...' : 'Publish Version'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-dark-400 text-sm">Loading...</div>
        ) : versions.length === 0 ? (
          <div className="p-4 text-center text-dark-400 text-sm">
            <Tag size={24} className="mx-auto mb-2 text-dark-600" />
            No versions published yet
          </div>
        ) : (
          <div className="divide-y divide-dark-800">
            {versions.map(v => (
              <div key={v.id} className="p-3 hover:bg-dark-800/50">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-dark-100">v{v.version}</span>
                    {v.changelog && <span className="text-xs text-dark-400 truncate max-w-[150px]">{v.changelog}</span>}
                  </div>
                  <button
                    onClick={() => restoreVersion(v)}
                    className="p-1 hover:bg-dark-700 rounded text-dark-400 hover:text-primary-400 transition-colors"
                    title="Restore this version"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
                <div className="flex items-center gap-1 text-xs text-dark-500">
                  <Clock size={10} />
                  <span>{new Date(v.published_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
