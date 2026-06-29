import React, { useState } from 'react';
import { Search, Play, Globe, Code, Mail, MessageSquare, Database, Brain, GitMerge, Filter, Zap, Clock, Webhook } from 'lucide-react';

interface NodeItem {
  type: string;
  label: string;
  category: string;
  icon: any;
  color: string;
}

const nodes: NodeItem[] = [
  { type: 'trigger-manual', label: 'Manual Trigger', category: 'Triggers', icon: Play, color: 'text-green-400' },
  { type: 'trigger-cron', label: 'Cron', category: 'Triggers', icon: Clock, color: 'text-green-400' },
  { type: 'trigger-webhook', label: 'Webhook', category: 'Triggers', icon: Webhook, color: 'text-green-400' },
  { type: 'http-request', label: 'HTTP Request', category: 'Actions', icon: Globe, color: 'text-blue-400' },
  { type: 'set', label: 'Set', category: 'Actions', icon: Zap, color: 'text-teal-400' },
  { type: 'code', label: 'Code', category: 'Actions', icon: Code, color: 'text-yellow-400' },
  { type: 'email', label: 'Email', category: 'Actions', icon: Mail, color: 'text-orange-400' },
  { type: 'slack', label: 'Slack', category: 'Actions', icon: MessageSquare, color: 'text-purple-400' },
  { type: 'postgresql', label: 'PostgreSQL', category: 'Actions', icon: Database, color: 'text-cyan-400' },
  { type: 'ai-agent', label: 'AI Agent', category: 'AI', icon: Brain, color: 'text-pink-400' },
  { type: 'if', label: 'IF', category: 'Logic', icon: Filter, color: 'text-amber-400' },
  { type: 'merge', label: 'Merge', category: 'Logic', icon: GitMerge, color: 'text-indigo-400' }
];

export default function NodePalette() {
  const [search, setSearch] = useState('');
  const categories = [...new Set(nodes.map(n => n.category))];

  const filteredNodes = nodes.filter(n =>
    n.label.toLowerCase().includes(search.toLowerCase())
  );

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-64 bg-dark-900 border-r border-dark-700 h-full overflow-y-auto">
      <div className="p-3 border-b border-dark-700">
        <h3 className="text-sm font-semibold text-dark-200 mb-2">Nodes</h3>
        <div className="relative">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-dark-400" />
          <input
            type="text"
            placeholder="Search nodes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-dark-800 border border-dark-600 rounded-md pl-7 pr-3 py-1.5 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500"
          />
        </div>
      </div>
      <div className="p-2">
        {categories.map(category => (
          <div key={category} className="mb-3">
            <div className="text-xs font-medium text-dark-400 uppercase tracking-wider px-2 mb-1">{category}</div>
            {filteredNodes.filter(n => n.category === category).map(node => (
              <div
                key={node.type}
                draggable
                onDragStart={(e) => onDragStart(e, node.type)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-grab hover:bg-dark-800 transition-colors"
              >
                <node.icon size={16} className={node.color} />
                <span className="text-sm text-dark-200">{node.label}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
