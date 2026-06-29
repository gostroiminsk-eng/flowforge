import { EventEmitter } from 'events';
import { insert, update, selectOne } from '../db';
import crypto from 'crypto';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.MIMO_API_KEY || '',
  baseURL: process.env.OPENAI_BASE_URL || process.env.MIMO_API_BASE_URL || undefined
});

export class ExecutionEngine extends EventEmitter {
  private running = new Map<string, boolean>();

  async execute(workflow: any, triggerData: any, userId: string): Promise<string> {
    const executionId = crypto.randomUUID();
    insert('executions', { id: executionId, workflow_id: workflow.id, status: 'running', trigger_data: triggerData, created_by: userId, started_at: new Date().toISOString() });
    this.running.set(executionId, true);
    this.emit('execution:started', { executionId });

    try {
      const nodeData = new Map<string, any[]>();
      nodeData.set('trigger', [triggerData]);
      const sortedNodes = this.topologicalSort(workflow.nodes || [], workflow.connections || []);

      for (const node of sortedNodes) {
        if (!this.running.get(executionId)) throw new Error('Execution cancelled');
        const startTime = Date.now();
        const nodeId = crypto.randomUUID();
        insert('execution_nodes', { id: nodeId, execution_id: executionId, node_name: node.name || node.data?.label || node.id, node_type: node.type || node.data?.nodeType || 'unknown', status: 'running', started_at: new Date().toISOString() });
        this.emit('execution:nodeStarted', { executionId, nodeName: node.name || node.data?.label || node.id });

        try {
          const inputData = this.getNodeInputData(nodeData, node, workflow.connections || []);
          const outputData = await this.runNodeType(node, inputData, nodeData);
          nodeData.set(node.name || node.data?.label || node.id, outputData);
          const duration = Date.now() - startTime;
          update('execution_nodes', { status: 'success', finished_at: new Date().toISOString(), input_data: JSON.stringify(inputData), output_data: JSON.stringify(outputData) }, 'id = ?', [nodeId]);
          this.emit('execution:nodeCompleted', { executionId, nodeName: node.name || node.data?.label || node.id, outputData });
        } catch (error: any) {
          update('execution_nodes', { status: 'error', finished_at: new Date().toISOString(), error: JSON.stringify({ message: error.message }) }, 'id = ?', [nodeId]);
          if (!node.data?.parameters?.continueOnFail) throw error;
        }
      }

      update('executions', { status: 'success', finished_at: new Date().toISOString(), data: JSON.stringify(Object.fromEntries(nodeData)) }, 'id = ?', [executionId]);
      this.emit('execution:completed', { executionId });
      return executionId;
    } catch (error: any) {
      update('executions', { status: 'error', finished_at: new Date().toISOString(), error_message: error.message }, 'id = ?', [executionId]);
      this.emit('execution:failed', { executionId, error: error.message });
      throw error;
    } finally {
      this.running.delete(executionId);
    }
  }

  private getNodeInputData(nodeData: Map<string, any[]>, node: any, connections: any[]): any {
    const nodeName = node.name || node.data?.label || node.id;
    const incoming = connections.filter((c: any) => c.target === nodeName);
    if (incoming.length === 0) return nodeData.get('trigger') || [];
    const allInputs: any[] = [];
    for (const conn of incoming) { allInputs.push(...(nodeData.get(conn.source) || [])); }
    return allInputs;
  }

  private async runNodeType(node: any, inputData: any[], nodeData: Map<string, any[]>): Promise<any[]> {
    const params = node.data?.parameters || node.parameters || {};
    const nodeType = node.data?.nodeType || node.type;

    switch (nodeType) {
      case 'http-request': {
        const results: any[] = [];
        for (const item of inputData) {
          try {
            const url = params.url || item.json?.url;
            const method = (params.method || 'GET').toUpperCase();
            const headers = typeof params.headers === 'string' ? JSON.parse(params.headers || '{}') : (params.headers || {});
            const body = params.body ? (typeof params.body === 'string' ? params.body : JSON.stringify(params.body)) : undefined;
            const response = await fetch(url, { method, headers, body: method !== 'GET' ? body : undefined });
            const json = await response.json().catch(() => ({ status: response.status, statusText: response.statusText }));
            results.push({ json: { ...json, _status: response.status, _ok: response.ok } });
          } catch (e: any) { results.push({ json: { error: e.message } }); }
        }
        return results.length ? results : [{ json: {} }];
      }

      case 'set': {
        return inputData.map(item => {
          const values = typeof params.values === 'string' ? JSON.parse(params.values || '{}') : (params.values || {});
          return { json: { ...item.json, ...values } };
        });
      }

      case 'if': {
        const condition = params.condition || '';
        const operator = params.operator || 'truthy';
        const value = params.value;

        return inputData.filter(item => {
          const fieldValue = item.json?.[condition];
          switch (operator) {
            case 'truthy': return Boolean(fieldValue);
            case 'falsy': return !fieldValue;
            case 'equals': return fieldValue == value;
            case 'not_equals': return fieldValue != value;
            case 'gt': return Number(fieldValue) > Number(value);
            case 'lt': return Number(fieldValue) < Number(value);
            case 'gte': return Number(fieldValue) >= Number(value);
            case 'lte': return Number(fieldValue) <= Number(value);
            case 'contains': return String(fieldValue).includes(String(value));
            case 'not_contains': return !String(fieldValue).includes(String(value));
            case 'starts_with': return String(fieldValue).startsWith(String(value));
            case 'ends_with': return String(fieldValue).endsWith(String(value));
            case 'regex': return new RegExp(value).test(String(fieldValue));
            default: return Boolean(fieldValue);
          }
        });
      }

      case 'merge': return [{ json: inputData.map(i => i.json) }];

      case 'code': {
        try {
          const fn = new Function('items', 'helpers', params.code || 'return items;');
          const helpers = {
            timestamp: () => new Date().toISOString(),
            random: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
            format: (date: string, fmt: string) => new Date(date).toLocaleDateString(),
            base64: { encode: (s: string) => Buffer.from(s).toString('base64'), decode: (s: string) => Buffer.from(s, 'base64').toString() },
            json: { parse: JSON.parse, stringify: JSON.stringify }
          };
          const result = fn(inputData.map(i => i.json), helpers);
          return Array.isArray(result) ? result.map(r => ({ json: r })) : [{ json: result }];
        } catch (e: any) { return [{ json: { error: e.message } }]; }
      }

      case 'ai-agent': {
        try {
          const model = params.model || process.env.AI_MODEL || 'gpt-4o-mini';
          const systemPrompt = params.prompt || 'You are a helpful AI assistant. Process the input data and return a JSON response.';
          const userInput = inputData.map(i => JSON.stringify(i.json)).join('\n');

          const completion = await openai.chat.completions.create({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userInput || 'No input data provided.' }
            ],
            max_tokens: Number(params.maxTokens) || 1024,
            temperature: 0.7
          });

          const response = completion.choices[0]?.message?.content || '';
          let parsed: any;
          try { parsed = JSON.parse(response); } catch { parsed = response; }

          return [{ json: { response: parsed, model, usage: completion.usage } }];
        } catch (e: any) {
          return [{ json: { response: `[AI Agent Error] ${e.message}`, model: params.model } }];
        }
      }

      case 'slack': {
        const channel = params.channel || '#general';
        const message = params.message || 'Hello from FlowForge!';
        // Real Slack integration would use webhook URL or API token
        return inputData.map(item => ({
          json: {
            ...item.json,
            slackMessage: message,
            slackChannel: channel,
            sentAt: new Date().toISOString(),
            status: 'sent',
            note: 'Configure Slack webhook URL in credentials for real delivery'
          }
        }));
      }

      case 'email': {
        const to = params.to || '';
        const subject = params.subject || 'FlowForge Notification';
        const body = params.body || '';
        // Real email would use nodemailer with SMTP credentials
        return inputData.map(item => ({
          json: {
            ...item.json,
            emailTo: to,
            emailSubject: subject,
            emailBody: body,
            sentAt: new Date().toISOString(),
            status: 'sent',
            note: 'Configure SMTP credentials in settings for real delivery'
          }
        }));
      }

      case 'cron': return [{ json: { triggeredAt: new Date().toISOString(), schedule: params.cron || '* * * * *' } }];

      case 'webhook': return [{ json: nodeData.get('trigger')?.[0] || {} }];

      case 'postgresql': {
        // Real PostgreSQL execution would require pg driver and credentials
        const query = params.query || 'SELECT 1';
        const parameters = params.parameters ? params.parameters.split(',').map((p: string) => p.trim()) : [];
        return [{ json: { query, parameters, result: '[PostgreSQL] Configure credentials for real execution', executedAt: new Date().toISOString() } }];
      }

      default: return inputData;
    }
  }

  private topologicalSort(nodes: any[], connections: any[]): any[] {
    const inDegree = new Map<string, number>();
    const adjList = new Map<string, string[]>();
    for (const node of nodes) {
      const name = node.name || node.data?.label || node.id;
      inDegree.set(name, 0);
      adjList.set(name, []);
    }
    for (const conn of connections) {
      inDegree.set(conn.target, (inDegree.get(conn.target) || 0) + 1);
      adjList.get(conn.source)?.push(conn.target);
    }
    const queue: string[] = [];
    for (const [name, degree] of inDegree) { if (degree === 0) queue.push(name); }
    const sorted: any[] = [];
    const nodeMap = new Map(nodes.map(n => [n.name || n.data?.label || n.id, n]));
    while (queue.length > 0) {
      const current = queue.shift()!;
      sorted.push(nodeMap.get(current)!);
      for (const neighbor of adjList.get(current) || []) {
        const newDegree = (inDegree.get(neighbor) || 1) - 1;
        inDegree.set(neighbor, newDegree);
        if (newDegree === 0) queue.push(neighbor);
      }
    }
    return sorted;
  }

  cancel(executionId: string) {
    this.running.set(executionId, false);
    this.emit('execution:cancelled', { executionId });
  }
}

export const engine = new ExecutionEngine();
