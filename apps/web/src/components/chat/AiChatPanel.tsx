import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { useWorkflowStore } from '../../stores/workflow';
import { nanoid } from 'nanoid';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function AiChatPanel() {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: 'Hi! I\'m FlowForge AI. I can help you build workflows, debug issues, or explain how nodes work. What would you like to do?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { addNode, nodes, edges } = useWorkflowStore();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { id: nanoid(), role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const allMessages = [...messages, userMessage].map(m => ({ role: m.role, content: m.content }));
      const response = await fetch('http://localhost:3001/trpc/ai.chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('flowforge-auth') ? JSON.parse(localStorage.getItem('flowforge-auth')!).state?.token || '' : ''}`
        },
        body: JSON.stringify({
          messages: allMessages,
          workflowContext: { nodes: nodes.length, edges: edges.length }
        })
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.result?.data?.content || 'I received your message. How can I help?';
        setMessages(prev => [...prev, { id: nanoid(), role: 'assistant', content }]);
      } else {
        const fallback = generateLocalResponse(input, nodes, edges);
        setMessages(prev => [...prev, { id: nanoid(), role: 'assistant', content: fallback }]);
      }
    } catch {
      const fallback = generateLocalResponse(input, nodes, edges);
      setMessages(prev => [...prev, { id: nanoid(), role: 'assistant', content: fallback }]);
    }

    setIsLoading(false);
  };

  function generateLocalResponse(input: string, nodes: any[], edges: any[]): string {
    const lower = input.toLowerCase();

    if (lower.includes('create') || lower.includes('workflow') || lower.includes('build')) {
      return `I can help you build a workflow! Here's a suggested structure:

1. **Manual Trigger** → Start point
2. **HTTP Request** → Fetch data from API
3. **Set** → Transform the data
4. **IF** → Check conditions
5. **Email/Slack** → Send notifications

Drag nodes from the palette on the left to build this. Connect them by dragging from one node's output to another's input.`;
    }

    if (lower.includes('error') || lower.includes('debug') || lower.includes('fail')) {
      return `To debug workflow errors:

1. Check the **Execution Log** panel at the bottom
2. Click on a failed node to see its input/output data
3. Common issues:
   - Missing credentials → Add them in Settings > Credentials
   - Invalid JSON → Check your data format
   - Network errors → Verify URLs and API keys`;
    }

    if (lower.includes('node') || lower.includes('http') || lower.includes('request')) {
      return `**HTTP Request Node** is used to call external APIs.

Configure:
- **Method**: GET, POST, PUT, DELETE
- **URL**: The API endpoint
- **Headers**: Authentication tokens, content type
- **Body**: Request payload (for POST/PUT)

Tip: Use expressions like \`{{ $json.id }}\` to reference data from previous nodes.`;
    }

    return `I understand you're asking about: "${input}"

I can help with:
- **Building workflows** → Drag and connect nodes
- **Node configuration** → Click a node to see its settings
- **Execution debugging** → Check the logs panel
- **API integration** → Use HTTP Request nodes

Try asking something specific like "Create a workflow to send emails" or "How do webhooks work?"`;
  }

  return (
    <div className="w-80 bg-dark-900 border-l border-dark-700 h-full flex flex-col">
      <div className="p-3 border-b border-dark-700 flex items-center gap-2">
        <Sparkles size={16} className="text-primary-400" />
        <h3 className="text-sm font-semibold text-dark-200">AI Assistant</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : ''}`}>
            {msg.role === 'assistant' && (
              <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0">
                <Bot size={12} className="text-primary-400" />
              </div>
            )}
            <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
              msg.role === 'user' ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-200'
            }`}>
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
            {msg.role === 'user' && (
              <div className="w-6 h-6 rounded-full bg-dark-600 flex items-center justify-center flex-shrink-0">
                <User size={12} className="text-dark-300" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center">
              <Bot size={12} className="text-primary-400" />
            </div>
            <div className="bg-dark-800 rounded-lg px-3 py-2 text-sm text-dark-400">
              Thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-3 border-t border-dark-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Ask AI assistant..."
            className="flex-1 bg-dark-800 border border-dark-600 rounded-md px-3 py-1.5 text-sm text-dark-100 placeholder-dark-400 focus:outline-none focus:border-primary-500"
          />
          <button
            onClick={sendMessage}
            disabled={isLoading}
            className="px-3 py-1.5 bg-primary-600 hover:bg-primary-500 disabled:bg-primary-600/50 text-white rounded-md transition-colors"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
