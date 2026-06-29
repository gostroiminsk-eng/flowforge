import { z } from 'zod';

export const WorkflowStatus = z.enum(['draft', 'active', 'inactive']);
export type WorkflowStatus = z.infer<typeof WorkflowStatus>;

export const ExecutionStatus = z.enum(['queued', 'running', 'success', 'error', 'cancelled']);
export type ExecutionStatus = z.infer<typeof ExecutionStatus>;

export const NodeTypeCategory = z.enum(['trigger', 'action', 'transform', 'logic', 'ai', 'code']);
export type NodeTypeCategory = z.infer<typeof NodeTypeCategory>;

export const EnvironmentType = z.enum(['dev', 'stage', 'prod']);
export type EnvironmentType = z.infer<typeof EnvironmentType>;

export interface NodePosition {
  x: number;
  y: number;
}

export interface WorkflowNode {
  id: string;
  type: string;
  position: NodePosition;
  parameters: Record<string, any>;
  credentials?: string;
  name: string;
  typeVersion?: number;
}

export interface WorkflowConnection {
  source: string;
  target: string;
  sourceOutput?: number;
  targetInput?: number;
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  status: WorkflowStatus;
  nodes: WorkflowNode[];
  connections: WorkflowConnection[];
  settings: WorkflowSettings;
  createdBy: string;
  teamId?: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowSettings {
  errorWorkflow?: string;
  timezone?: string;
  saveExecutionProgress?: boolean;
  saveManualExecutions?: boolean;
  callerPolicy?: string;
}

export interface Execution {
  id: string;
  workflowId: string;
  workflowVersionId?: string;
  status: ExecutionStatus;
  triggerData?: any;
  startedAt: Date;
  finishedAt?: Date;
  duration?: number;
  data?: any;
  errorMessage?: string;
  createdBy: string;
  environmentId?: string;
}

export interface NodeExecutionData {
  json: any;
  binary?: Record<string, any>;
  pairedItem?: any;
}

export interface INodeDescription {
  displayName: string;
  name: string;
  version: number;
  icon?: string;
  group: string;
  description: string;
  inputs: string[];
  outputs: string[];
  credentials?: string[];
  properties: INodeProperty[];
}

export interface INodeProperty {
  displayName: string;
  name: string;
  type: string;
  default?: any;
  description?: string;
  required?: boolean;
  options?: { name: string; value: string }[];
  placeholder?: string;
  typeOptions?: Record<string, any>;
}

export interface CredentialType {
  name: string;
  displayName: string;
  documentationUrl?: string;
  properties: INodeProperty[];
}

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  avatarUrl: z.string().optional(),
  isActive: z.boolean(),
  createdAt: z.date()
});
export type User = z.infer<typeof UserSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().optional(),
  lastName: z.string().optional()
});
export type RegisterInput = z.infer<typeof RegisterSchema>;
