import React, { useCallback, useRef, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap, ReactFlowProvider, useReactFlow, ReactFlowInstance, Connection } from 'reactflow';
import 'reactflow/dist/style.css';
import TriggerNode from '../nodes/TriggerNode';
import ActionNode from '../nodes/ActionNode';
import { useWorkflowStore } from '../../stores/workflow';
import { useExecutionStore } from '../../stores/execution';
import { useAuthStore } from '../../stores/auth';
import { Save, Play } from 'lucide-react';

const API = 'http://localhost:3001';
const nodeTypes = { trigger: TriggerNode, action: ActionNode };

function FlowCanvasInner() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, addNode, workflowName, workflowId, isDirty } = useWorkflowStore();
  const { token } = useAuthStore();
  const { startExecution, connectWebSocket } = useExecutionStore();

  const onDragOver = useCallback((event: React.DragEvent) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    const type = event.dataTransfer.getData('application/reactflow');
    if (!type || !reactFlowInstance) return;
    const position = reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    addNode(type, position);
  }, [reactFlowInstance, addNode]);

  const handleSave = useCallback(async () => {
    if (!workflowId) return;
    try {
      await fetch(`${API}/api/workflows/${workflowId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ nodes: nodes.map(n => ({ id: n.id, type: n.type, position: n.position, data: n.data })), connections: edges.map(e => ({ source: e.source, target: e.target, sourceHandle: e.sourceHandle, targetHandle: e.targetHandle })) })
      });
    } catch (err) { console.error('Save failed:', err); }
  }, [nodes, edges, workflowId, token]);

  const handleRun = useCallback(async () => {
    if (!workflowId) return;
    try {
      const res = await fetch(`${API}/api/workflows/${workflowId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ data: { source: 'manual', timestamp: new Date().toISOString() } })
      });
      if (res.ok) {
        const data = await res.json();
        startExecution(data.executionId);
        connectWebSocket(data.executionId);
      }
    } catch (err) { console.error('Run failed:', err); }
  }, [workflowId, token]);

  return (
    <div className="flex-1 h-full">
      <div className="h-10 bg-dark-900 border-b border-dark-700 flex items-center px-3 gap-2">
        <span className="text-sm font-medium text-dark-200">{workflowName}</span>
        {isDirty && <span className="text-xs text-amber-400">*unsaved</span>}
        <div className="flex-1" />
        <button onClick={handleSave} className="flex items-center gap-1 px-2 py-1 text-xs text-dark-300 hover:text-dark-100 hover:bg-dark-800 rounded"><Save size={14} /> Save</button>
        <button onClick={handleRun} className="flex items-center gap-1 px-2 py-1 text-xs bg-green-600 hover:bg-green-500 text-white rounded"><Play size={14} /> Run</button>
      </div>
      <div ref={reactFlowWrapper} className="h-[calc(100%-2.5rem)]">
        <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onInit={setReactFlowInstance} onDrop={onDrop} onDragOver={onDragOver} nodeTypes={nodeTypes} fitView className="bg-dark-950">
          <Background color="#334155" gap={20} />
          <Controls />
          <MiniMap nodeColor="#475569" maskColor="rgba(0,0,0,0.7)" className="!bg-dark-900 !border-dark-700" />
        </ReactFlow>
      </div>
    </div>
  );
}

export default function FlowCanvas() {
  return (<ReactFlowProvider><FlowCanvasInner /></ReactFlowProvider>);
}

