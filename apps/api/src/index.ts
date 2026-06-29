import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import dotenv from 'dotenv';
import { appRouter } from './trpc/router';
import { Context } from './trpc/index';
import { verifyToken } from './auth/middleware';
import { engine } from './engine';
import { authRoutes } from './auth/routes';
import { workflowRoutes } from './routes/workflows';
import { csvRoutes } from './routes/csv';
import { workflowExportRoutes } from './routes/workflow-export';
import { webhookRoutes } from './routes/webhooks';
import { startCronScheduler } from './cron';

dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

app.use('/api/auth', authRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/csv', csvRoutes);
app.use('/api/workflow-export', workflowExportRoutes);
app.use('/api/webhooks', webhookRoutes);

app.use('/trpc', createExpressMiddleware({
  router: appRouter,
  createContext: ({ req }): Context => {
    const authHeader = req.headers.authorization;
    let user = undefined;
    if (authHeader?.startsWith('Bearer ')) {
      user = verifyToken(authHeader.slice(7)) || undefined;
    }
    return { user, req };
  },
  onError: ({ error }) => {
    console.error('tRPC Error:', error.message);
  }
}));

const wss = new WebSocketServer({ server, path: '/ws/executions' });
const clients = new Map<string, Set<any>>();

wss.on('connection', (ws) => {
  const id = Math.random().toString(36).slice(2);
  clients.set(id, new Set([ws]));
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === 'subscribe') {
        const executionId = msg.executionId;
        if (!clients.has(executionId)) clients.set(executionId, new Set());
        clients.get(executionId)!.add(ws);
      }
    } catch {}
  });
  ws.on('close', () => {
    clients.delete(id);
    for (const [, set] of clients) set.delete(ws);
  });
});

engine.on('execution:nodeCompleted', (data) => {
  const subs = clients.get(data.executionId);
  if (subs) {
    const msg = JSON.stringify({ type: 'nodeCompleted', ...data });
    for (const ws of subs) { if (ws.readyState === 1) ws.send(msg); }
  }
});

engine.on('execution:completed', (data) => {
  const subs = clients.get(data.executionId);
  if (subs) {
    const msg = JSON.stringify({ type: 'completed', ...data });
    for (const ws of subs) { if (ws.readyState === 1) ws.send(msg); }
  }
  clients.delete(data.executionId);
});

server.listen(PORT, () => {
  console.log(`FlowForge API running on http://localhost:${PORT}`);
  console.log(`REST API: http://localhost:${PORT}/api/`);
  console.log(`WebSocket: ws://localhost:${PORT}/ws/executions`);
  startCronScheduler();
});

export type { AppRouter } from './trpc/router';
