import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import NodePalette from '../components/canvas/NodePalette';
import FlowCanvas from '../components/canvas/FlowCanvas';
import NodeConfigPanel from '../components/panels/NodeConfigPanel';
import AiChatPanel from '../components/chat/AiChatPanel';
import VoiceAssistant from '../components/voice/VoiceAssistant';
import ExecutionLogPanel from '../components/panels/ExecutionLogPanel';
import VersionPanel from '../components/panels/VersionPanel';
import { useWorkflowStore } from '../stores/workflow';
import { useAuthStore } from '../stores/auth';
import { Mic, MessageSquare, Tag } from 'lucide-react';

const API = 'http://localhost:3001';

export default function WorkflowEditorPage() {
  const { id } = useParams();
  const { token } = useAuthStore();
  const { selectedNode, setWorkflow } = useWorkflowStore();
  const [rightPanel, setRightPanel] = useState<'config' | 'ai' | 'voice' | 'versions'>('config');

  useEffect(() => {
    if (id && token) {
      fetch(`${API}/api/workflows/${id}`, { headers: { 'Authorization': `Bearer ${token}` } })
        .then(res => res.json())
        .then(wf => { if (wf.id) setWorkflow(wf.id, wf.name, wf.nodes || [], wf.connections || []); })
        .catch(console.error);
    }
  }, [id, token]);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div className="flex flex-1 overflow-hidden">
        <NodePalette />
        <div className="flex-1 flex flex-col overflow-hidden">
          <FlowCanvas />
          <ExecutionLogPanel />
        </div>
        {selectedNode ? (
          <NodeConfigPanel />
        ) : (
          <div className="w-10 bg-dark-900 border-l border-dark-700 flex flex-col items-center py-2 gap-2">
            <button onClick={() => setRightPanel('config')} className={`p-2 rounded-md transition-colors ${rightPanel === 'config' ? 'bg-primary-600/20 text-primary-400' : 'text-dark-400 hover:text-dark-200'}`} title="Config">
              <MessageSquare size={16} />
            </button>
            <button onClick={() => setRightPanel('ai')} className={`p-2 rounded-md transition-colors ${rightPanel === 'ai' ? 'bg-primary-600/20 text-primary-400' : 'text-dark-400 hover:text-dark-200'}`} title="AI Chat">
              <span className="text-sm font-bold">AI</span>
            </button>
            <button onClick={() => setRightPanel('voice')} className={`p-2 rounded-md transition-colors ${rightPanel === 'voice' ? 'bg-primary-600/20 text-primary-400' : 'text-dark-400 hover:text-dark-200'}`} title="Voice">
              <Mic size={16} />
            </button>
            <button onClick={() => setRightPanel('versions')} className={`p-2 rounded-md transition-colors ${rightPanel === 'versions' ? 'bg-primary-600/20 text-primary-400' : 'text-dark-400 hover:text-dark-200'}`} title="Versions">
              <Tag size={16} />
            </button>
          </div>
        )}
        {!selectedNode && rightPanel === 'ai' && <AiChatPanel />}
        {!selectedNode && rightPanel === 'voice' && <VoiceAssistant />}
        {!selectedNode && rightPanel === 'versions' && <VersionPanel onClose={() => setRightPanel('config')} />}
      </div>
    </div>
  );
}
