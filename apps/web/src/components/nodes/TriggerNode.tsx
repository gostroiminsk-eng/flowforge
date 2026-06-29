import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Play } from 'lucide-react';

const TriggerNode = memo(({ data, selected }: NodeProps) => {
  return (
    <div className={`bg-dark-800 border-2 rounded-lg p-3 min-w-[180px] ${selected ? 'border-primary-500 shadow-lg shadow-primary-500/20' : 'border-dark-600'}`}>
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
          <Play size={16} className="text-green-400" />
        </div>
        <div>
          <div className="text-xs text-dark-400">Trigger</div>
          <div className="text-sm font-medium text-dark-100">{data.label}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="w-3 h-3 !bg-green-500" />
    </div>
  );
});

TriggerNode.displayName = 'TriggerNode';
export default TriggerNode;
