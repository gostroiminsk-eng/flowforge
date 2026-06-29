import Database from 'better-sqlite3';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const dbPath = process.env.SQLITE_DB_PATH || path.join(__dirname, '../../flowforge.db');
const sqlite = new Database(dbPath);

sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
    first_name TEXT, last_name TEXT, avatar_url TEXT, is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS workflows (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, status TEXT DEFAULT 'draft',
    nodes TEXT DEFAULT '[]', connections TEXT DEFAULT '[]', settings TEXT DEFAULT '{}',
    created_by TEXT NOT NULL, team_id TEXT, tags TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS workflow_versions (
    id TEXT PRIMARY KEY, workflow_id TEXT NOT NULL, version INTEGER NOT NULL,
    nodes TEXT NOT NULL, connections TEXT NOT NULL, changelog TEXT,
    published_at TEXT DEFAULT (datetime('now')), published_by TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS executions (
    id TEXT PRIMARY KEY, workflow_id TEXT NOT NULL, workflow_version_id TEXT,
    status TEXT DEFAULT 'queued', trigger_data TEXT, started_at TEXT DEFAULT (datetime('now')),
    finished_at TEXT, duration INTEGER, data TEXT, error_message TEXT,
    created_by TEXT NOT NULL, environment_id TEXT
  );
  CREATE TABLE IF NOT EXISTS execution_nodes (
    id TEXT PRIMARY KEY, execution_id TEXT NOT NULL, node_name TEXT NOT NULL,
    node_type TEXT NOT NULL, status TEXT DEFAULT 'queued', started_at TEXT, finished_at TEXT,
    input_data TEXT, output_data TEXT, error TEXT
  );
  CREATE TABLE IF NOT EXISTS credentials (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, data TEXT NOT NULL,
    iv TEXT NOT NULL, auth_tag TEXT NOT NULL, created_by TEXT NOT NULL,
    team_id TEXT, shared INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS environments (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, color TEXT, is_default INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS environment_variables (
    id TEXT PRIMARY KEY, environment_id TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL,
    secret INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(environment_id, key)
  );
  CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT, is_system INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS permissions (
    id TEXT PRIMARY KEY, resource TEXT NOT NULL, action TEXT NOT NULL, description TEXT,
    UNIQUE(resource, action)
  );
  CREATE TABLE IF NOT EXISTS role_permissions (
    role_id TEXT NOT NULL, permission_id TEXT NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS user_roles (
    user_id TEXT NOT NULL, role_id TEXT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY, user_id TEXT, action TEXT NOT NULL, resource TEXT NOT NULL,
    resource_id TEXT, details TEXT, ip_address TEXT, created_at TEXT DEFAULT (datetime('now'))
  );
`);

// Seed default roles and permissions
function seedRBAC() {
  const rolesExist = sqlite.prepare('SELECT COUNT(*) as count FROM roles').get() as any;
  if (rolesExist.count > 0) return;

  const roles = [
    { id: 'role-admin', name: 'admin', description: 'Full system access', is_system: 1 },
    { id: 'role-editor', name: 'editor', description: 'Can create and edit workflows', is_system: 1 },
    { id: 'role-viewer', name: 'viewer', description: 'Read-only access', is_system: 1 }
  ];

  const permissions = [
    { id: 'perm-workflow-create', resource: 'workflow', action: 'create', description: 'Create workflows' },
    { id: 'perm-workflow-read', resource: 'workflow', action: 'read', description: 'View workflows' },
    { id: 'perm-workflow-update', resource: 'workflow', action: 'update', description: 'Edit workflows' },
    { id: 'perm-workflow-delete', resource: 'workflow', action: 'delete', description: 'Delete workflows' },
    { id: 'perm-workflow-execute', resource: 'workflow', action: 'execute', description: 'Run workflows' },
    { id: 'perm-execution-read', resource: 'execution', action: 'read', description: 'View executions' },
    { id: 'perm-execution-delete', resource: 'execution', action: 'delete', description: 'Delete executions' },
    { id: 'perm-credential-create', resource: 'credential', action: 'create', description: 'Create credentials' },
    { id: 'perm-credential-read', resource: 'credential', action: 'read', description: 'View credentials' },
    { id: 'perm-credential-update', resource: 'credential', action: 'update', description: 'Edit credentials' },
    { id: 'perm-credential-delete', resource: 'credential', action: 'delete', description: 'Delete credentials' },
    { id: 'perm-environment-manage', resource: 'environment', action: 'manage', description: 'Manage environments' },
    { id: 'perm-user-manage', resource: 'user', action: 'manage', description: 'Manage users and roles' },
    { id: 'perm-settings-manage', resource: 'settings', action: 'manage', description: 'Manage system settings' }
  ];

  const rolePermissions = [
    // Admin: all permissions
    ...permissions.map(p => ({ role_id: 'role-admin', permission_id: p.id })),
    // Editor: workflow + execution + credential (no user/env/settings management)
    'perm-workflow-create', 'perm-workflow-read', 'perm-workflow-update', 'perm-workflow-delete', 'perm-workflow-execute',
    'perm-execution-read', 'perm-execution-delete',
    'perm-credential-create', 'perm-credential-read', 'perm-credential-update', 'perm-credential-delete',
    // Viewer: read-only
    'perm-workflow-read', 'perm-execution-read', 'perm-credential-read'
  ];

  const insertRole = sqlite.prepare('INSERT OR IGNORE INTO roles (id, name, description, is_system) VALUES (?, ?, ?, ?)');
  const insertPerm = sqlite.prepare('INSERT OR IGNORE INTO permissions (id, resource, action, description) VALUES (?, ?, ?, ?)');
  const insertRolePerm = sqlite.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');

  const seedTx = sqlite.transaction(() => {
    for (const r of roles) insertRole.run(r.id, r.name, r.description, r.is_system);
    for (const p of permissions) insertPerm.run(p.id, p.resource, p.action, p.description);
    for (const rp of rolePermissions) {
      if (typeof rp === 'string') {
        insertRolePerm.run('role-editor', rp);
      } else {
        insertRolePerm.run(rp.role_id, rp.permission_id);
      }
    }
  });
  seedTx();
  console.log('[DB] Seeded default roles and permissions');
}

seedRBAC();

export { sqlite };

function serializeValue(v: any): any {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
}

export function select(table: string, conditions?: string, params: any[] = []): any[] {
  let sql = `SELECT * FROM ${table}`;
  if (conditions) sql += ` WHERE ${conditions}`;
  return sqlite.prepare(sql).all(...params);
}

export function selectOne(table: string, conditions: string, params: any[] = []): any | undefined {
  return sqlite.prepare(`SELECT * FROM ${table} WHERE ${conditions}`).get(...params);
}

export function insert(table: string, data: Record<string, any>): any {
  const id = data.id || crypto.randomUUID();
  const fullData = { id, ...data };
  const columns = Object.keys(fullData);
  const values = columns.map(k => serializeValue(fullData[k]));
  const placeholders = columns.map(() => '?').join(',');
  sqlite.prepare(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${placeholders})`).run(...values);
  return fullData;
}

export function update(table: string, data: Record<string, any>, conditions: string, params: any[] = []): any {
  const entries = Object.entries(data);
  const sets = entries.map(([k]) => `${k} = ?`).join(', ');
  const values = entries.map(([, v]) => serializeValue(v));
  return sqlite.prepare(`UPDATE ${table} SET ${sets} WHERE ${conditions}`).run(...values, ...params);
}

export function remove(table: string, conditions: string, params: any[] = []): any {
  return sqlite.prepare(`DELETE FROM ${table} WHERE ${conditions}`).run(...params);
}
