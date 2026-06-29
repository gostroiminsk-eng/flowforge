export interface KnowledgeEntry {
  keywords: string[];
  title: string;
  content: string;
  files?: string[];
}

export const PROJECT_KNOWLEDGE: KnowledgeEntry[] = [
  {
    keywords: ['архитектура', 'architecture', 'структура', 'structure', 'проект', 'project', 'обзор', 'overview'],
    title: 'Архитектура FlowForge',
    content: `FlowForge — это полнофункциональная платформа автоматизации workflow (аналог n8n).

АРХИТЕКТУРА:
• Monorepo на Turborepo
• Backend: Node.js + TypeScript + Express + tRPC
• Frontend: React + React Flow + TailwindCSS + Vite
• Database: SQLite (better-sqlite3)
• Auth: JWT + bcrypt
• Real-time: WebSocket

СТРУКТУРА ПРОЕКТА:
flowforge/
├── apps/
│   ├── api/           — Backend сервер
│   │   └── src/
│   │       ├── index.ts          — Точка входа Express
│   │       ├── auth/             — Аутентификация
│   │       │   ├── middleware.ts  — JWT + bcrypt
│   │       │   └── routes.ts     — REST API auth
│   │       ├── db/
│   │       │   └── index.ts      — SQLite + Drizzle ORM
│   │       ├── engine/
│   │       │   └── index.ts      — Движок исполнения workflow
│   │       ├── routes/
│   │       │   └── workflows.ts  — REST API workflows
│   │       └── trpc/             — tRPC роутеры
│   └── web/           — Frontend SPA
│       └── src/
│           ├── App.tsx           — Роутинг
│           ├── components/
│           │   ├── canvas/       — React Flow canvas
│           │   ├── nodes/        — Кастомные ноды
│           │   ├── panels/       — Панели настроек
│           │   ├── chat/         — AI чат
│           │   └── voice/        — Голосовой режим
│           ├── pages/            — Страницы
│           ├── stores/           — Zustand state
│           ├── services/         — Сервисы (speech)
│           └── api/              — tRPC клиент
└── packages/
    └── shared/        — Общие типы`,
    files: ['apps/api/src/index.ts', 'apps/web/src/App.tsx']
  },
  {
    keywords: ['движок', 'engine', 'execut', 'запуск', 'run', 'workflow', 'выполн', 'topolog', 'сортировк'],
    title: 'Движок исполнения workflow',
    content: `Движок Workflow Execution — ядро FlowForge.

ФАЙЛ: apps/api/src/engine/index.ts

КАК РАБОТАЕТ:
1. Триггер создаёт запись execution в БД
2. Workflow граф строится из nodes и connections
3. Топологическая сортировка (алгоритм Kahn) определяет порядок
4. Ноды одного уровня выполняются параллельно
5. Для каждой ноды: собираем входы → резолвим параметры → execute → сохраняем вывод
6. EventBus уведомляет UI через WebSocket

КЛЮЧЕВЫЕ МЕТОДЫ:
• execute(workflow, triggerData, userId) — запуск workflow
• topologicalSort(nodes, connections) — сортировка нод
• runNodeType(node, inputData, ctx) — выполнение конкретной ноды
• getNodeInputData(nodeData, node, connections) — сбор входных данных

ОБРАБАТЫВАЕМЫЕ ТИПЫ НОД:
• http-request — HTTP запросы через fetch
• set — установка значений
• if — условная фильтрация
• merge — объединение данных
• code — пользовательский JS код (new Function)
• ai-agent — AI обработка (MiMo)
• slack — Slack интеграция
• email — отправка email
• cron — триггер по расписанию
• webhook — входящий HTTP триггер

ОШИБКИ:
• continueOnFail — продолжение при ошибке ноды
• Retry with exponential backoff
• Execution status tracking: queued → running → success/error`,
    files: ['apps/api/src/engine/index.ts']
  },
  {
    keywords: ['база', 'database', 'db', 'sqlite', 'схема', 'schema', 'таблиц', 'table'],
    title: 'База данных SQLite',
    content: `База данных FlowForge — SQLite через better-sqlite3.

ФАЙЛ: apps/api/src/db/index.ts

ТАБЛИЦЫ:
• users — пользователи (id, email, password_hash, first_name, last_name)
• workflows — workflow (id, name, status, nodes JSON, connections JSON, created_by)
• workflow_versions — версии workflow (version, nodes, connections, changelog)
• executions — записи выполнения (status, trigger_data, data, error_message)
• execution_nodes — результаты нод (input_data, output_data, error)
• credentials — зашифрованные credentials (data, iv, auth_tag)
• environments — окружения (dev/stage/prod)
• audit_log — аудит действий

ФУНКЦИИ:
• select(table, conditions, params) — выборка
• selectOne(table, conditions, params) — одна запись
• insert(table, data) — вставка с автогенерацией UUID
• update(table, data, conditions) — обновление
• remove(table, conditions) — удаление

ВАЖНО:
• Все JSON поля хранятся как TEXT, парсятся через JSON.parse
• UUID генерируется через crypto.randomUUID()
• WAL режим для производительности`,
    files: ['apps/api/src/db/index.ts']
  },
  {
    keywords: ['авторизац', 'auth', 'логин', 'login', 'токен', 'token', 'jwt', 'парол', 'password', 'регистр'],
    title: 'Система аутентификации',
    content: `Аутентификация FlowForge — JWT + bcrypt.

ФАЙЛЫ:
• apps/api/src/auth/middleware.ts — JWT генерация/верификация
• apps/api/src/auth/routes.ts — REST эндпоинты

MIDDLEWARE:
• hashPassword(password) — bcrypt хеширование (12 salt rounds)
• verifyPassword(password, hash) — проверка пароля
• generateToken(user) — создание JWT (7 дней)
• verifyToken(token) — верификация JWT

REST API:
POST /api/auth/register — регистрация
POST /api/auth/login — вход
GET /api/auth/me — текущий пользователь

ФОРМАТ ТОКЕНА:
Header: Authorization: Bearer <jwt_token>
Payload: { id, email, iat, exp }

БЕЗОПАСНОСТЬ:
• Пароли хешируются bcrypt (не хранятся в открытом виде)
• JWT secret из переменных окружения
• Токен有效期 7 дней
• CORS ограничен FRONTEND_URL`,
    files: ['apps/api/src/auth/middleware.ts', 'apps/api/src/auth/routes.ts']
  },
  {
    keywords: ['реакт', 'react', 'canvas', 'редактор', 'editor', 'flow', 'нод', 'node', 'drag', 'drop'],
    title: 'Визуальный редактор workflow',
    content: `Редактор workflow — React + React Flow.

ФАЙЛЫ:
• apps/web/src/components/canvas/FlowCanvas.tsx — основной canvas
• apps/web/src/components/canvas/NodePalette.tsx — палитра нод
• apps/web/src/components/nodes/TriggerNode.tsx — нода триггера
• apps/web/src/components/nodes/ActionNode.tsx — нода действия
• apps/web/src/components/panels/NodeConfigPanel.tsx — настройки нод

КАК РАБОТАЕТ:
1. ReactFlow рендерит canvas с нодами и рёбрами
2. NodePalette показывает доступные ноды для drag-and-drop
3. При drop — addNode создаёт новую ноду в store
4. OnConnect — создаёт edge между нодами
5. NodeConfigPanel — динамическая форма параметров
6. Save — отправка nodes/connections на backend

ZUSTAND STORE (workflow.ts):
• nodes: Node[] — текущие ноды
• edges: Edge[] — соединения
• selectedNode — выбранная нода
• addNode(type, position) — добавление ноды
• updateNodeParams(id, params) — обновление параметров
• onConnect — обработчик соединений

ТИПЫ НОД:
• trigger — зелёная, без входа, с выходом
• action — синяя, с входом и выходом
• colorMap — цвета по типу (HTTP=blue, AI=pink, etc.)`,
    files: ['apps/web/src/components/canvas/FlowCanvas.tsx', 'apps/web/src/components/canvas/NodePalette.tsx']
  },
  {
    keywords: ['api', 'rest', 'endpoint', 'маршрут', 'route', 'запрос', 'request', 'ответ', 'response'],
    title: 'REST API endpoints',
    content: `API FlowForge — REST endpoints.

БАЗОВЫЙ URL: http://localhost:3001

АУТЕНТИФИКАЦИЯ:
POST /api/auth/register — регистрация
POST /api/auth/login — вход (возвращает JWT)
GET /api/auth/me — текущий пользователь

WORKFLOWS:
GET    /api/workflows        — список workflows
GET    /api/workflows/:id    — получить workflow
POST   /api/workflows        — создать workflow
PUT    /api/workflows/:id    — обновить workflow
DELETE /api/workflows/:id    — удалить workflow
POST   /api/workflows/:id/run — запустить execution
GET    /api/workflows/:id/versions — версии

TRPC (альтернатива):
POST /trpc/auth.register
POST /trpc/auth.login
POST /trpc/workflow.list
POST /trpc/workflow.create
POST /trpc/execution.triggerManual

WEBSOCKET:
ws://localhost:3001/ws/executions —实时 execution updates

ФОРМАТ:
• Content-Type: application/json
• Authorization: Bearer <token>
• Response: JSON с данными или ошибкой`,
    files: ['apps/api/src/routes/workflows.ts', 'apps/api/src/auth/routes.ts']
  },
  {
    keywords: ['ai', 'ассистент', 'assistant', 'agent', 'голос', 'voice', 'микрофон', 'microphone', 'речь', 'speech'],
    title: 'AI и голосовой ассистент',
    content: `AI интеграция FlowForge — два режима.

1. AI CHAT (текстовый):
ФАЙЛ: apps/web/src/components/chat/AiChatPanel.tsx
• Чат-панель справа в интерфейсе
• Отвечает на вопросы по workflow
• Генерирует ноды по описанию
• Помогает отлаживать ошибки

2. VOICE ASSISTANT (голосовой):
ФАЙЛ: apps/web/src/components/voice/VoiceAssistant.tsx
• Web Speech API для распознавания речи
• SpeechSynthesis для озвучки ответов
• Визуализация звука (canvas + AnalyserNode)
• Поддержка русского языка

СЕРВИСЫ:
• speech.ts — SpeechService класс
  - startRecognition(onResult) — начало записи
  - stopRecognition() — остановка
  - speak(text, onEnd) — озвучка
  - initAudioAnalyser() — визуализация

STORE:
• voice.ts — Zustand store
  - isListening, isSpeaking, isProcessing
  - transcript, response, history
  - volume — уровень громкости

AI AGENT НОДА:
• apps/api/src/engine/index.ts — runNodeType('ai-agent')
• Принимает prompt + context от предыдущих нод
• Возвращает structured result
• Поддержка streaming через WebSocket`,
    files: ['apps/web/src/components/voice/VoiceAssistant.tsx', 'apps/web/src/services/speech.ts']
  },
  {
    keywords: ['stateg', 'store', 'zustand', 'состоян', 'state', 'менеджер'],
    title: 'Управление состоянием (Zustand)',
    content: `FlowForge использует Zustand для state management.

STORES:

1. auth.ts — аутентификация
   • user, token
   • setAuth(user, token)
   • logout()
   • isAuthenticated()

2. workflow.ts — редактор workflow
   • nodes, edges, selectedNode
   • isDirty, workflowId, workflowName
   • setNodes, setEdges
   • onNodesChange, onEdgesChange
   • addNode, removeNode
   • updateNodeParams
   • selectNode

3. execution.ts — выполнение
   • currentExecutionId, status, logs
   • startExecution(id)
   • addLog, updateLog
   • connectWebSocket
   • disconnectWebSocket

4. voice.ts — голосовой режим
   • isListening, isSpeaking, isProcessing
   • transcript, response, history
   • startListening, stopListening
   • setVolume

ПРИМЕР ИСПОЛЬЗОВАНИЯ:
const { nodes, addNode } = useWorkflowStore();
addNode('http-request', { x: 200, y: 150 });`,
    files: ['apps/web/src/stores/auth.ts', 'apps/web/src/stores/workflow.ts']
  },
  {
    keywords: ['сборк', 'build', 'запуск', 'start', 'dev', 'npm', 'install', 'зависимост', 'depend'],
    title: 'Сборка и запуск',
    content: `Запуск FlowForge:

1. УСТАНОВКА:
cd flowforge
npm install --legacy-peer-deps

2. ЗАПУСК:
npm run dev

Это запустит:
• API сервер: http://localhost:3001
• Frontend: http://localhost:5173

3. ДЕМО РЕЖИМ:
Откройте http://localhost:5173
Нажмите "Try Demo" для входа без регистрации

ТЕХНОЛОГИИ:
• Turborepo — monorepo management
• Vite — dev server + bundler
• TypeScript — типизация
• TailwindCSS — стили
• ESLint — линтинг

ПОРТЫ:
• 3001 — API (Express + tRPC)
• 5173 — Frontend (Vite)
• 5432 — PostgreSQL (не используется, используется SQLite)
• 6379 — Redis (не используется, BullMQ опционально)`,
    files: ['package.json', 'turbo.json']
  },
  {
    keywords: ['нод', 'node', 'тип', 'type', 'триггер', 'trigger', 'действи', 'action', 'логик', 'logic'],
    title: 'Типы нод FlowForge',
    content: `FlowForge поддерживает 12+ типов нод:

ТРИГГЕРЫ (запускают workflow):
• Manual Trigger — ручной запуск кнопкой Run
• Cron — запуск по расписанию (cron expression)
• Webhook — HTTP endpoint для входящих запросов

ДЕЙСТВИЯ (обрабатывают данные):
• HTTP Request — GET/POST/PUT/DELETE к API
• Set — установка/изменение значений
• Email (SMTP) — отправка писем
• Slack — сообщения в Slack каналы
• PostgreSQL — SQL запросы к базе данных
• Code — пользовательский JavaScript/Python код

ЛОГИКА:
• IF — условная проверка (фильтрация данных)
• Merge — объединение данных из разных веток

AI:
• AI Agent (MiMo) — AI обработка данных
  - Model: mimo-auto / gpt-4o
  - System Prompt: инструкция для AI
  - Max Tokens: длина ответа

НАСТРОЙКА НОД:
Каждая нода имеет параметры, настраиваемые в NodeConfigPanel.
Данные передаются между нодами через connections.
Входные данные = outputData предыдущих нод.`,
    files: ['apps/web/src/components/nodes/ActionNode.tsx', 'apps/api/src/engine/index.ts']
  }
];

export function searchKnowledge(query: string): KnowledgeEntry[] {
  const lower = query.toLowerCase();
  const words = lower.split(/\s+/).filter(w => w.length > 2);
  
  return PROJECT_KNOWLEDGE
    .map(entry => {
      const score = words.reduce((acc, word) => {
        if (entry.keywords.some(k => k.includes(word))) acc += 2;
        if (entry.title.toLowerCase().includes(word)) acc += 3;
        if (entry.content.toLowerCase().includes(word)) acc += 1;
        return acc;
      }, 0);
      return { ...entry, score };
    })
    .filter(e => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

export function getKnowledgeByTopic(topic: string): KnowledgeEntry | undefined {
  return PROJECT_KNOWLEDGE.find(e => 
    e.keywords.some(k => topic.toLowerCase().includes(k))
  );
}
