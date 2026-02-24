export interface SalesforceOrg {
  id: string;
  name: string;
  instanceUrl: string;
  clientId: string;
  clientSecret?: string;
  username: string;
  environment: 'production' | 'sandbox' | 'developer';
  status: 'active' | 'inactive' | 'error' | 'testing';
  lastSync?: Date;
  apiVersion: string;
  enableCDC: boolean;
  enableBulkApi: boolean;
  objects: string[];
  createdAt: Date;
}

export interface ExchangeConfig {
  id: string;
  name: string;
  serverType: 'on-premise' | 'office365' | 'hybrid';
  ewsUrl?: string;
  tenantId?: string;
  clientId: string;
  clientSecret?: string;
  serviceAccount: string;
  authMethod: 'oauth2' | 'basic' | 'ntlm';
  status: 'active' | 'inactive' | 'error' | 'testing';
  lastSync?: Date;
  enablePushNotifications: boolean;
  webhookUrl?: string;
  createdAt: Date;
}

export interface MappingRule {
  id: string;
  name: string;
  objectType: 'calendar' | 'email' | 'task' | 'contact';
  direction: 'sf_to_exchange' | 'exchange_to_sf' | 'bidirectional';
  sfField: string;
  exchangeField: string;
  transform?: string;
  isRequired: boolean;
  isActive: boolean;
  conflictStrategy: 'sf_wins' | 'exchange_wins' | 'last_write_wins' | 'manual';
  defaultValue?: string;
}

export interface SyncJob {
  id: string;
  objectType: 'calendar' | 'email' | 'task' | 'contact';
  direction: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'retrying';
  recordsTotal: number;
  recordsProcessed: number;
  recordsFailed: number;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
}

export interface QueueMetric {
  objectType: 'calendar' | 'email' | 'task' | 'contact' | 'dlq';
  depth: number;
  maxDepth: number;
  processingRate: number;
  errorRate: number;
  color: string;
}

export interface AlertRule {
  id: string;
  name: string;
  condition: string;
  threshold: number;
  severity: 'P1' | 'P2' | 'P3';
  channel: 'pagerduty' | 'opsgenie' | 'email' | 'slack';
  isActive: boolean;
}

export type NavItem = {
  id: string;
  label: string;
  icon: string;
  route: string;
  badge?: number;
};
