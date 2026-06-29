import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, ArrowRight, Globe, Mail, MessageSquare, Database, Brain } from 'lucide-react';
import { useAuthStore } from '../stores/auth';

const API = 'http://localhost:3001';

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: any;
  nodes: any[];
  connections: any[];
}

const templates: Template[] = [
  {
    id: 'http-api-monitor',
    name: 'HTTP API Monitor',
    description: 'Monitor an API endpoint and send alerts on failure',
    category: 'Monitoring',
    icon: Globe,
    nodes: [
      { id: 'trigger', type: 'trigger', position: { x: 50, y: 200 }, data: { label: 'Cron Trigger', nodeType: 'trigger-cron', parameters: { cron: '*/5 * * * *' } } },
      { id: 'http', type: 'action', position: { x: 300, y: 200 }, data: { label: 'HTTP Request', nodeType: 'http-request', parameters: { method: 'GET', url: 'https://api.example.com/health' } } },
      { id: 'if', type: 'action', position: { x: 550, y: 200 }, data: { label: 'IF', nodeType: 'if', parameters: { condition: 'error' } } },
      { id: 'slack', type: 'action', position: { x: 800, y: 200 }, data: { label: 'Slack', nodeType: 'slack', parameters: { channel: '#alerts', message: 'API is down!' } } }
    ],
    connections: [
      { source: 'trigger', target: 'http' },
      { source: 'http', target: 'if' },
      { source: 'if', target: 'slack' }
    ]
  },
  {
    id: 'email-notifications',
    name: 'Email Notifications',
    description: 'Send email notifications from webhook triggers',
    category: 'Communication',
    icon: Mail,
    nodes: [
      { id: 'trigger', type: 'trigger', position: { x: 50, y: 200 }, data: { label: 'Webhook', nodeType: 'trigger-webhook', parameters: {} } },
      { id: 'set', type: 'action', position: { x: 300, y: 200 }, data: { label: 'Set', nodeType: 'set', parameters: { values: { subject: 'New Notification', body: 'You have a new notification' } } } },
      { id: 'email', type: 'action', position: { x: 550, y: 200 }, data: { label: 'Email', nodeType: 'email', parameters: { to: 'admin@example.com' } } }
    ],
    connections: [
      { source: 'trigger', target: 'set' },
      { source: 'set', target: 'email' }
    ]
  },
  {
    id: 'ai-data-processor',
    name: 'AI Data Processor',
    description: 'Process incoming data with AI agent for classification',
    category: 'AI',
    icon: Brain,
    nodes: [
      { id: 'trigger', type: 'trigger', position: { x: 50, y: 200 }, data: { label: 'Manual Trigger', nodeType: 'trigger-manual', parameters: {} } },
      { id: 'ai', type: 'action', position: { x: 300, y: 200 }, data: { label: 'AI Agent', nodeType: 'ai-agent', parameters: {} } },
      { id: 'set', type: 'action', position: { x: 550, y: 200 }, data: { label: 'Set', nodeType: 'set', parameters: { values: { processed: true } } } }
    ],
    connections: [
      { source: 'trigger', target: 'ai' },
      { source: 'ai', target: 'set' }
    ]
  },
  {
    id: 'data-pipeline',
    name: 'Data Pipeline',
    description: 'Fetch, transform, and store data from external APIs',
    category: 'Data',
    icon: Database,
    nodes: [
      { id: 'trigger', type: 'trigger', position: { x: 50, y: 200 }, data: { label: 'Cron Trigger', nodeType: 'trigger-cron', parameters: { cron: '0 * * * *' } } },
      { id: 'http', type: 'action', position: { x: 300, y: 200 }, data: { label: 'HTTP Request', nodeType: 'http-request', parameters: { method: 'GET', url: 'https://api.example.com/data' } } },
      { id: 'code', type: 'action', position: { x: 550, y: 200 }, data: { label: 'Code', nodeType: 'code', parameters: { code: 'return items.map(item => ({ json: { ...item, processed: true } }));' } } },
      { id: 'set', type: 'action', position: { x: 800, y: 200 }, data: { label: 'Set', nodeType: 'set', parameters: { values: { stored: true } } } }
    ],
    connections: [
      { source: 'trigger', target: 'http' },
      { source: 'http', target: 'code' },
      { source: 'code', target: 'set' }
    ]
  }
];

export default function TemplatesPage() {
  const navigate = useNavigate();
  const { token } = useAuthStore();

  const useTemplate = async (template: Template) => {
    try {
      const res = await fetch(`${API}/api/workflows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          name: template.name,
          description: template.description,
          nodes: template.nodes,
          connections: template.connections
        })
      });
      if (res.ok) {
        const wf = await res.json();
        navigate(`/workflow/${wf.id}`);
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-dark-100">Templates</h1>
          <p className="text-sm text-dark-400 mt-1">Start with a pre-built workflow template</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map(template => {
            const Icon = template.icon;
            return (
              <div key={template.id} className="bg-dark-900 border border-dark-700 rounded-xl p-5 hover:border-dark-600 transition-colors">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                    <Icon size={20} className="text-primary-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-dark-100">{template.name}</h3>
                    <p className="text-xs text-dark-400 mt-1">{template.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-dark-800 text-dark-400">{template.category}</span>
                  <div className="flex items-center gap-1 text-xs text-dark-400">
                    <span>{template.nodes.length} nodes</span>
                    <ArrowRight size={12} />
                  </div>
                </div>
                <button
                  onClick={() => useTemplate(template)}
                  className="w-full mt-4 flex items-center justify-center gap-2 px-3 py-2 bg-dark-800 hover:bg-dark-700 border border-dark-600 text-dark-200 rounded-lg text-sm transition-colors"
                >
                  <Copy size={14} /> Use Template
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
