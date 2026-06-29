import { z } from 'zod';

export const NodeParameterSchema = z.record(z.any());
export type NodeParameterValues = z.infer<typeof NodeParameterSchema>;

export interface INodeType {
  description: INodeDescription;
  execute(ctx: INodeExecuteContext): Promise<NodeExecutionData[][]>;
}

export interface INodeExecuteContext {
  getInputData(): NodeExecutionData[][];
  getNodeParameter(name: string, itemIndex: number): any;
  getCredentials(type: string): Promise<Record<string, any>>;
  getWorkflowStaticData(type: string): Record<string, any>;
  getWorkflow(): any;
  getCurrentNode(): any;
  getExecution(): any;
  getEnvironmentVariable(key: string): string | undefined;
  prepareBinaryData(data: Buffer, fileName: string, mimeType?: string): any;
  helpers: {
    httpRequest(options: any): Promise<any>;
    httpRequestWithAuthentication(type: string, options: any): Promise<any>;
    sleep(ms: number): Promise<void>;
    binaryToString(item: any): Promise<string>;
    returnJsonArray(jsonData: any[]): NodeExecutionData[];
  };
  logger: any;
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
  type: 'string' | 'number' | 'boolean' | 'options' | 'multiOptions' | 'json' | 'dateTime' | 'collection' | 'fixedCollection' | 'text' | 'code' | 'url';
  default?: any;
  description?: string;
  required?: boolean;
  options?: { name: string; value: string }[];
  placeholder?: string;
  typeOptions?: Record<string, any>;
}
