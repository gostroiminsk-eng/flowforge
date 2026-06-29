import React, { useState } from 'react';
import { CheckCircle, XCircle, Clock, Loader2, Terminal, ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { useExecutionStore } from '../../stores/execution';

export default function ExecutionLogPanel() {
  const { logs, status, currentExecutionId } = useExecutionStore();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showPanel, setShowPanel] = useState(true);

  if (!currentExecutionId) {
    return (
      <div className="h-48 bg-dark-900 border-t border-dark-700 flex items-center justify-center text-dark-400 text-sm">
        <Terminal size={16} className="mr-2" />
        Run a workflow to see execution logs
      </div>
    );
  }

  const statusIcon: Record<string, React.ReactNode> = {
    running: <Loader2 size={14} className="text-blue-400 animate-spin" />,
    success: <CheckCircle size={14} className="text-green-400" />,
    error: <XCircle size={14} className="text-red-400" />
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (!showPanel) {
    return (
      <div className="h-8 bg-dark-900 border-t border-dark-700 flex items-center px-3 gap-2 cursor-pointer" onClick={() => setShowPanel(true)}>
        <Terminal size={12} className="text-dark-400" />
        <span className="text-xs text-dark-400">Execution Log ({logs.length} nodes)</span>
        {status && (
          <span className={`text-xs px-1.5 py-0.5 rounded ${
            status === 'success' ? 'bg-green-500/20 text-green-400' :
            status === 'error' ? 'bg-red-500/20 text-red-400' :
            'bg-blue-500/20 text-blue-400'
          }`}>{status}</span>
        )}
        <ChevronDown size={12} className="text-dark-500 ml-auto" />
      </div>
    );
  }

  return (
    <div className="h-64 bg-dark-900 border-t border-dark-700 flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b border-dark-700">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setShowPanel(false)}>
          <Terminal size={14} className="text-dark-400" />
          <span className="text-xs font-medium text-dark-300">Execution Log</span>
          {status && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              status === 'success' ? 'bg-green-500/20 text-green-400' :
              status === 'error' ? 'bg-red-500/20 text-red-400' :
              'bg-blue-500/20 text-blue-400'
            }`}>
              {status}
            </span>
          )}
        </div>
        <span className="text-xs text-dark-500">{logs.length} nodes executed</span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-dark-500 text-xs">
            Waiting for execution...
          </div>
        ) : (
          <div className="divide-y divide-dark-800">
            {logs.map((log, i) => {
              const isExpanded = expanded === log.nodeName;
              return (
                <div key={i}>
                  <div
                    className="flex items-center gap-3 px-3 py-2 hover:bg-dark-800/50 cursor-pointer"
                    onClick={() => setExpanded(isExpanded ? null : log.nodeName)}
                  >
                    {isExpanded ? <ChevronDown size={12} className="text-dark-500" /> : <ChevronRight size={12} className="text-dark-500" />}
                    {statusIcon[log.status as keyof typeof statusIcon] || <Clock size={14} className="text-dark-400" />}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-dark-200 truncate">{log.nodeName}</div>
                      {log.error && <div className="text-xs text-red-400 truncate">{log.error}</div>}
                    </div>
                    {log.duration != null && (
                      <span className="text-xs text-dark-500">{log.duration}ms</span>
                    )}
                  </div>
                  {isExpanded && (
                    <div className="px-6 pb-2 space-y-2">
                      {log.inputData && (
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-xs font-medium text-dark-400">Input</span>
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(JSON.stringify(log.inputData, null, 2)); }} className="text-dark-500 hover:text-dark-300">
                              <Copy size={10} />
                            </button>
                          </div>
                          <pre className="bg-dark-800 rounded-md p-2 text-xs text-dark-300 overflow-x-auto max-h-32 overflow-y-auto font-mono">
                            {JSON.stringify(log.inputData, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.outputData && (
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-xs font-medium text-dark-400">Output</span>
                            <button onClick={(e) => { e.stopPropagation(); copyToClipboard(JSON.stringify(log.outputData, null, 2)); }} className="text-dark-500 hover:text-dark-300">
                              <Copy size={10} />
                            </button>
                          </div>
                          <pre className="bg-dark-800 rounded-md p-2 text-xs text-dark-300 overflow-x-auto max-h-32 overflow-y-auto font-mono">
                            {JSON.stringify(log.outputData, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
