import { create } from 'zustand';
import { Node, Edge, Connection } from 'reactflow';
import { nanoid } from 'nanoid';

interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNode: Node | null;
  isDirty: boolean;
  workflowId: string | null;
  workflowName: string;

  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  onNodesChange: (changes: any[]) => void;
  onEdgesChange: (changes: any[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (type: string, position: { x: number; y: number }) => void;
  removeNode: (nodeId: string) => void;
  updateNodeParams: (nodeId: string, params: Record<string, any>) => void;
  selectNode: (node: Node | null) => void;
  setWorkflow: (id: string, name: string, nodes: Node[], edges: Edge[]) => void;
  reset: () => void;
}

const defaultNodes: Node[] = [
  { id: 'trigger', type: 'trigger', position: { x: 50, y: 200 }, data: { label: 'Manual Trigger', parameters: {} } }
];

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodes: defaultNodes,
  edges: [],
  selectedNode: null,
  isDirty: false,
  workflowId: null,
  workflowName: 'Untitled Workflow',

  setNodes: (nodes) => set({ nodes, isDirty: true }),
  setEdges: (edges) => set({ edges, isDirty: true }),

  onNodesChange: (changes) => {
    const nodes = [...get().nodes];
    for (const change of changes) {
      if (change.type === 'position' && change.position) {
        const idx = nodes.findIndex(n => n.id === change.id);
        if (idx !== -1) nodes[idx] = { ...nodes[idx], position: change.position };
      }
      if (change.type === 'select') {
        const node = nodes.find(n => n.id === change.id);
        if (change.selected && node) set({ selectedNode: node });
      }
      if (change.type === 'remove') {
        const idx = nodes.findIndex(n => n.id === change.id);
        if (idx !== -1) nodes.splice(idx, 1);
      }
    }
    set({ nodes, isDirty: true });
  },

  onEdgesChange: (changes) => {
    const edges = [...get().edges];
    for (const change of changes) {
      if (change.type === 'remove') {
        const idx = edges.findIndex(e => e.id === change.id);
        if (idx !== -1) edges.splice(idx, 1);
      }
    }
    set({ edges, isDirty: true });
  },

  onConnect: (connection) => {
    const edge: Edge = {
      id: `e-${connection.source}-${connection.target}`,
      source: connection.source || '',
      target: connection.target || '',
      sourceHandle: connection.sourceHandle || undefined,
      targetHandle: connection.targetHandle || undefined,
      animated: true,
      style: { stroke: '#3b82f6' }
    };
    set({ edges: [...get().edges, edge], isDirty: true });
  },

  addNode: (type, position) => {
    const id = `node-${nanoid(8)}`;
    const nodeTypeMap: Record<string, string> = {
      'http-request': 'HTTP Request',
      'set': 'Set',
      'if': 'IF',
      'code': 'Code',
      'merge': 'Merge',
      'slack': 'Slack',
      'email': 'Email',
      'ai-agent': 'AI Agent'
    };
    const node: Node = {
      id,
      type: type === 'trigger' ? 'trigger' : 'action',
      position,
      data: { label: nodeTypeMap[type] || type, nodeType: type, parameters: {} }
    };
    set({ nodes: [...get().nodes, node], isDirty: true });
  },

  removeNode: (nodeId) => {
    set({
      nodes: get().nodes.filter(n => n.id !== nodeId),
      edges: get().edges.filter(e => e.source !== nodeId && e.target !== nodeId),
      selectedNode: get().selectedNode?.id === nodeId ? null : get().selectedNode,
      isDirty: true
    });
  },

  updateNodeParams: (nodeId, params) => {
    const nodes = get().nodes.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, parameters: { ...n.data.parameters, ...params } } } : n
    );
    set({ nodes, isDirty: true });
  },

  selectNode: (node) => set({ selectedNode: node }),

  setWorkflow: (id, name, nodes, edges) => set({ workflowId: id, workflowName: name, nodes, edges, isDirty: false }),

  reset: () => set({ nodes: defaultNodes, edges: [], selectedNode: null, isDirty: false, workflowId: null, workflowName: 'Untitled Workflow' })
}));
