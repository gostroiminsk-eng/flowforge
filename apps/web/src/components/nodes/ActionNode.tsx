import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Zap, Globe, Code, Mail, MessageSquare, Database, Brain, GitMerge, Filter } from 'lucide-react';

const iconMap: Record<string, any> = {
  'http-request': Globe,
  'code': Code,
  'email': Mail,
  'slack': MessageSquare,
  'postgresql': Database,
  'mysql': Database,
  'ai-agent': Brain,
  'merge': GitMerge,
  'if': Filter,
  'set': Zap
};

const colorMap: Record<string, string> = {
  'http-request': 'bg-blue-500/20 text-blue-400',
  'code': 'bg-yellow-500/20 text-yellow-400',
  'email': 'bg-orange-500/20 text-orange-400',
  'slack': 'bg-purple-500/20 text-purple-400',
  'postgresql': 'bg-cyan-500/20 text-cyan-400',
  'mysql': 'bg-cyan-500/20 text-cyan-400',
  'ai-agent': 'bg-pink-500/20 text-pink-400',
  'merge': 'bg-indigo-500/20 text-indigo-400',
  'if': 'bg-amber-500/20 text-amber-400',
  'set': 'bg-teal-500/20 text-teal-400'
};

const ActionNode = memo(({ data, selected }: NodeProps) => {
  const Icon = iconMap[data.nodeType as string] || Zap;
  const colorClass = colorMap[data.nodeType as string] || 'bg-dark-600 text-dark-300';

  return (
    <div className={`bg-dark-800 border-2 rounded-lg p-3 min-w-[180px] ${selected ? 'border-primary-500 shadow-lg shadow-primary-500/20' : 'border-dark-600'}`}>
      <Handle type="target" position={Position.Left} className="w-3 h-3 !bg-dark-400" />
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-lg ${colorClass} flex items-center justify-center`}>
          <Icon size={16} />
        </div>
        <div>
          <div className="text-xs text-dark-400">{data.nodeType || 'Action'}</div>
          <div className="text-sm font-medium text-dark-100">{data.label}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="w-3 h-3 !bg-primary-500" />
    </div>
  );
});

ActionNode.displayName = 'ActionNode';
export default ActionNode;
