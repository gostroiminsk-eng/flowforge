import { create } from 'zustand';

interface ExecutionLog {
  id: string;
  nodeName: string;
  status: 'running' | 'success' | 'error';
  inputData?: any;
  outputData?: any;
  error?: string;
  duration?: number;
}

interface ExecutionState {
  currentExecutionId: string | null;
  status: string | null;
  logs: ExecutionLog[];
  ws: WebSocket | null;

  startExecution: (executionId: string) => void;
  addLog: (log: ExecutionLog) => void;
  updateLog: (nodeName: string, updates: Partial<ExecutionLog>) => void;
  setStatus: (status: string) => void;
  clearLogs: () => void;
  connectWebSocket: (executionId: string) => void;
  disconnectWebSocket: () => void;
}

export const useExecutionStore = create<ExecutionState>((set, get) => ({
  currentExecutionId: null,
  status: null,
  logs: [],
  ws: null,

  startExecution: (executionId) => set({ currentExecutionId: executionId, status: 'running', logs: [] }),

  addLog: (log) => set({ logs: [...get().logs, log] }),

  updateLog: (nodeName, updates) => set({
    logs: get().logs.map(l => l.nodeName === nodeName ? { ...l, ...updates } : l)
  }),

  setStatus: (status) => set({ status }),

  clearLogs: () => set({ logs: [], status: null, currentExecutionId: null }),

  connectWebSocket: (executionId) => {
    const ws = new WebSocket(`ws://localhost:3001/ws/executions`);
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'subscribe', executionId }));
    };
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'nodeStarted') {
        get().addLog({ id: msg.nodeName, nodeName: msg.nodeName, status: 'running' });
      } else if (msg.type === 'nodeCompleted') {
        get().updateLog(msg.nodeName, {
          status: 'success',
          inputData: msg.inputData,
          outputData: msg.outputData
        });
      } else if (msg.type === 'completed') {
        get().setStatus('success');
      } else if (msg.type === 'failed') {
        get().setStatus('error');
      }
    };
    set({ ws });
  },

  disconnectWebSocket: () => {
    get().ws?.close();
    set({ ws: null });
  }
}));
