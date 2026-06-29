# FlowForge

Production-ready workflow automation platform (n8n alternative) with AI integration.

## Tech Stack

- **Backend**: Node.js + TypeScript (Express + tRPC)
- **Frontend**: React + React Flow + TailwindCSS + Vite
- **Database**: PostgreSQL (Drizzle ORM)
- **Queue**: BullMQ (Redis)
- **Auth**: JWT + bcrypt + RBAC
- **AI**: MiMo AI Agent integration

## Features

- Visual workflow canvas with drag-and-drop
- 16+ built-in node types (HTTP, Slack, Email, Code, AI, etc.)
- Real-time execution tracking via WebSocket
- AI Agent node for intelligent automation
- AI Chat assistant for building workflows
- Credential encryption (AES-256-GCM)
- RBAC role-based access control
- Environment management (dev/stage/prod)
- Version control with diff
- Plugin system for custom nodes

## Quick Start

```bash
# Install dependencies
npm install

# Start development
npm run dev
```

## Default Login

- Email: demo@flowforge.io
- Password: demo123

Or click "Try Demo" on the login page.
