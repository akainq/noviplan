// ACP (Agent Communication Protocol) v0.2.0 types
// Based on https://agentcommunicationprotocol.dev/spec/openapi.yaml

export type AcpRunStatus =
  | 'created'
  | 'in-progress'
  | 'awaiting'
  | 'cancelling'
  | 'cancelled'
  | 'completed'
  | 'failed';

export type AcpRunMode = 'sync' | 'async' | 'stream';

export type AcpErrorCode = 'server_error' | 'invalid_input' | 'not_found';

export interface AcpError {
  code: AcpErrorCode;
  message: string;
  data?: Record<string, unknown> | null;
}

export interface AcpMessagePart {
  name?: string;
  content_type: string;
  content?: string;
  content_encoding?: 'plain' | 'base64';
  content_url?: string;
  metadata?: AcpCitationMetadata | AcpTrajectoryMetadata | null;
}

export interface AcpCitationMetadata {
  kind: 'citation';
  start_index?: number | null;
  end_index?: number | null;
  url?: string | null;
  title?: string | null;
  description?: string | null;
}

export interface AcpTrajectoryMetadata {
  kind: 'trajectory';
  message?: string | null;
  tool_name?: string | null;
  tool_input?: Record<string, unknown> | null;
  tool_output?: Record<string, unknown> | null;
}

export interface AcpMessage {
  role: string;
  parts: AcpMessagePart[];
  created_at?: string;
  completed_at?: string;
}

export interface AcpCapability {
  name: string;
  description: string;
}

export interface AcpPerson {
  name: string;
  email?: string;
  url?: string;
}

export interface AcpLink {
  type: 'source-code' | 'container-image' | 'homepage' | 'documentation';
  url: string;
}

export interface AcpAgentMetadata {
  annotations?: Record<string, unknown>;
  documentation?: string;
  license?: string;
  programming_language?: string;
  natural_languages?: string[];
  framework?: string;
  capabilities?: AcpCapability[];
  domains?: string[];
  tags?: string[];
  created_at?: string;
  updated_at?: string;
  author?: AcpPerson;
  contributors?: AcpPerson[];
  links?: AcpLink[];
}

export interface AcpAgentStatus {
  avg_run_tokens?: number;
  avg_run_time_seconds?: number;
  success_rate?: number;
}

export interface AcpAgentManifest {
  name: string;
  description: string;
  input_content_types: string[];
  output_content_types: string[];
  metadata?: AcpAgentMetadata;
  status?: AcpAgentStatus;
}

export interface AcpAgentsListResponse {
  agents: AcpAgentManifest[];
}

export interface AcpRunCreateRequest {
  agent_name: string;
  session_id?: string;
  input: AcpMessage[];
  mode?: AcpRunMode;
}

export interface AcpRun {
  agent_name: string;
  session_id?: string;
  run_id: string;
  status: AcpRunStatus;
  await_request?: Record<string, unknown> | null;
  output: AcpMessage[];
  error?: AcpError | null;
  created_at: string;
  finished_at?: string;
}
