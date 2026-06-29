import React from 'react';
import { X } from 'lucide-react';
import { useWorkflowStore } from '../../stores/workflow';

const nodeConfigs: Record<string, { label: string; fields: { name: string; label: string; type: string; placeholder?: string; options?: string[] }[] }> = {
  'http-request': {
    label: 'HTTP Request',
    fields: [
      { name: 'method', label: 'Method', type: 'select', options: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] },
      { name: 'url', label: 'URL', type: 'text', placeholder: 'https://api.example.com' },
      { name: 'headers', label: 'Headers (JSON)', type: 'textarea', placeholder: '{"Content-Type": "application/json"}' },
      { name: 'body', label: 'Body (JSON)', type: 'textarea', placeholder: '{"key": "value"}' }
    ]
  },
  'set': {
    label: 'Set Values',
    fields: [
      { name: 'values', label: 'Values (JSON)', type: 'textarea', placeholder: '{"key": "value"}' }
    ]
  },
  'if': {
    label: 'IF Condition',
    fields: [
      { name: 'condition', label: 'Field Name', type: 'text', placeholder: 'fieldName' },
      { name: 'operator', label: 'Operator', type: 'select', options: ['truthy', 'falsy', 'equals', 'not_equals', 'gt', 'lt', 'gte', 'lte', 'contains', 'not_contains', 'starts_with', 'ends_with', 'regex'] },
      { name: 'value', label: 'Value', type: 'text', placeholder: 'Comparison value' }
    ]
  },
  'code': {
    label: 'Code',
    fields: [
      { name: 'language', label: 'Language', type: 'select', options: ['javascript', 'python'] },
      { name: 'code', label: 'Code', type: 'code', placeholder: 'return items.map(i => ({ ...i.json, processed: true }));' }
    ]
  },
  'email': {
    label: 'Email',
    fields: [
      { name: 'to', label: 'To', type: 'text', placeholder: 'user@example.com' },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Hello' },
      { name: 'body', label: 'Body', type: 'textarea', placeholder: 'Email content...' }
    ]
  },
  'slack': {
    label: 'Slack',
    fields: [
      { name: 'channel', label: 'Channel', type: 'text', placeholder: '#general' },
      { name: 'message', label: 'Message', type: 'textarea', placeholder: 'Hello from FlowForge!' }
    ]
  },
  'ai-agent': {
    label: 'AI Agent',
    fields: [
      { name: 'model', label: 'Model', type: 'select', options: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'] },
      { name: 'prompt', label: 'System Prompt', type: 'textarea', placeholder: 'You are a helpful assistant...' },
      { name: 'maxTokens', label: 'Max Tokens', type: 'text', placeholder: '1000' }
    ]
  },
  'postgresql': {
    label: 'PostgreSQL',
    fields: [
      { name: 'query', label: 'Query', type: 'textarea', placeholder: 'SELECT * FROM users WHERE id = $1' },
      { name: 'parameters', label: 'Parameters', type: 'text', placeholder: '1' }
    ]
  },
  'merge': {
    label: 'Merge',
    fields: []
  }
};

export default function NodeConfigPanel() {
  const { selectedNode, updateNodeParams, selectNode, removeNode } = useWorkflowStore();

  if (!selectedNode) return null;

  const nodeType = selectedNode.data?.nodeType || 'unknown';
  const config = nodeConfigs[nodeType] || { label: nodeType, fields: [] };
  const params = selectedNode.data?.parameters || {};

  const handleChange = (fieldName: string, value: any) => {
    updateNodeParams(selectedNode.id, { [fieldName]: value });
  };

  return (
    <div className="w-80 bg-dark-900 border-l border-dark-700 h-full overflow-y-auto">
      <div className="flex items-center justify-between p-3 border-b border-dark-700">
        <h3 className="text-sm font-semibold text-dark-200">{config.label}</h3>
        <button onClick={() => selectNode(null)} className="text-dark-400 hover:text-dark-200">
          <X size={16} />
        </button>
      </div>
      <div className="p-3 space-y-3">
        <div>
          <label className="text-xs text-dark-400 mb-1 block">Node Name</label>
          <input
            type="text"
            value={selectedNode.data?.label || ''}
            onChange={(e) => {
              const store = useWorkflowStore.getState();
              const nodes = store.nodes.map(n =>
                n.id === selectedNode.id ? { ...n, data: { ...n.data, label: e.target.value } } : n
              );
              store.setNodes(nodes);
            }}
            className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 focus:outline-none focus:border-primary-500"
          />
        </div>
        {config.fields.map(field => (
          <div key={field.name}>
            <label className="text-xs text-dark-400 mb-1 block">{field.label}</label>
            {field.type === 'select' ? (
              <select
                value={params[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 focus:outline-none focus:border-primary-500"
              >
                <option value="">Select...</option>
                {field.options?.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            ) : field.type === 'textarea' || field.type === 'code' ? (
              <textarea
                value={params[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={field.placeholder}
                rows={4}
                className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 font-mono focus:outline-none focus:border-primary-500 resize-none"
              />
            ) : (
              <input
                type={field.type}
                value={params[field.name] || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={field.placeholder}
                className="w-full bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 focus:outline-none focus:border-primary-500"
              />
            )}
          </div>
        ))}
        <button
          onClick={() => { removeNode(selectedNode.id); selectNode(null); }}
          className="w-full mt-4 px-3 py-2 bg-red-600/20 text-red-400 rounded-md text-sm hover:bg-red-600/30 transition-colors"
        >
          Delete Node
        </button>
      </div>
    </div>
  );
}
