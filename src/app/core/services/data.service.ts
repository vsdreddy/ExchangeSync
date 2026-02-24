import { Injectable, signal } from '@angular/core';
import { SalesforceOrg, ExchangeConfig, MappingRule, SyncJob, QueueMetric, AlertRule } from '../models';

@Injectable({ providedIn: 'root' })
export class DataService {

  // ─── Salesforce Orgs ────────────────────────────────────────────
  sfOrgs = signal<SalesforceOrg[]>([
    {
      id: 'sf-001',
      name: 'Production Org',
      instanceUrl: 'https://mycompany.my.salesforce.com',
      clientId: 'Connected App Client ID',
      username: 'integration@mycompany.com',
      environment: 'production',
      status: 'active',
      lastSync: new Date(Date.now() - 90000),
      apiVersion: '59.0',
      enableCDC: true,
      enableBulkApi: true,
      objects: ['Event', 'Task', 'EmailMessage', 'Contact'],
      createdAt: new Date('2024-01-15')
    },
    {
      id: 'sf-002',
      name: 'UAT Sandbox',
      instanceUrl: 'https://mycompany--uat.sandbox.my.salesforce.com',
      clientId: 'Sandbox Client ID',
      username: 'integration@mycompany.com.uat',
      environment: 'sandbox',
      status: 'active',
      lastSync: new Date(Date.now() - 300000),
      apiVersion: '59.0',
      enableCDC: true,
      enableBulkApi: false,
      objects: ['Event', 'Task', 'Contact'],
      createdAt: new Date('2024-03-10')
    }
  ]);

  // ─── Exchange Configs ────────────────────────────────────────────
  exchangeConfigs = signal<ExchangeConfig[]>([
    {
      id: 'ex-001',
      name: 'Corporate Exchange (O365)',
      serverType: 'office365',
      tenantId: '00000000-0000-0000-0000-000000000001',
      clientId: 'graph-api-client-id',
      serviceAccount: 'sync-service@mycompany.com',
      authMethod: 'oauth2',
      status: 'active',
      lastSync: new Date(Date.now() - 120000),
      enablePushNotifications: true,
      webhookUrl: 'https://sync.mycompany.com/webhook/exchange',
      createdAt: new Date('2024-01-15')
    },
    {
      id: 'ex-002',
      name: 'On-Prem Exchange 2019',
      serverType: 'on-premise',
      ewsUrl: 'https://mail.mycompany.com/EWS/Exchange.asmx',
      clientId: 'ews-client',
      serviceAccount: 'svc_sync@mycompany.local',
      authMethod: 'ntlm',
      status: 'inactive',
      enablePushNotifications: false,
      createdAt: new Date('2024-06-01')
    }
  ]);

  // ─── Mapping Rules ───────────────────────────────────────────────
  mappingRules = signal<MappingRule[]>([
    { id: 'mr-001', name: 'Event Subject', objectType: 'calendar', direction: 'bidirectional', sfField: 'Subject', exchangeField: 'Subject', isRequired: true, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-002', name: 'Event Start', objectType: 'calendar', direction: 'bidirectional', sfField: 'ActivityDateTime', exchangeField: 'Start.DateTime', isRequired: true, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-003', name: 'Event End', objectType: 'calendar', direction: 'bidirectional', sfField: 'EndDateTime', exchangeField: 'End.DateTime', isRequired: true, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-004', name: 'Event Body', objectType: 'calendar', direction: 'bidirectional', sfField: 'Description', exchangeField: 'Body.Content', isRequired: false, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-005', name: 'Email Subject', objectType: 'email', direction: 'sf_to_exchange', sfField: 'Subject', exchangeField: 'Subject', isRequired: true, isActive: true, conflictStrategy: 'sf_wins' },
    { id: 'mr-006', name: 'Email Body', objectType: 'email', direction: 'sf_to_exchange', sfField: 'HtmlBody', exchangeField: 'Body.Content', transform: 'html_to_mime', isRequired: false, isActive: true, conflictStrategy: 'sf_wins' },
    { id: 'mr-007', name: 'Task Subject', objectType: 'task', direction: 'bidirectional', sfField: 'Subject', exchangeField: 'Subject', isRequired: true, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-008', name: 'Task Status', objectType: 'task', direction: 'bidirectional', sfField: 'Status', exchangeField: 'Status', transform: 'task_status_map', isRequired: true, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-009', name: 'Task Due Date', objectType: 'task', direction: 'bidirectional', sfField: 'ActivityDate', exchangeField: 'DueDateTime.DateTime', isRequired: false, isActive: true, conflictStrategy: 'last_write_wins' },
    { id: 'mr-010', name: 'Contact FirstName', objectType: 'contact', direction: 'bidirectional', sfField: 'FirstName', exchangeField: 'GivenName', isRequired: true, isActive: true, conflictStrategy: 'sf_wins' },
    { id: 'mr-011', name: 'Contact LastName', objectType: 'contact', direction: 'bidirectional', sfField: 'LastName', exchangeField: 'Surname', isRequired: true, isActive: true, conflictStrategy: 'sf_wins' },
    { id: 'mr-012', name: 'Contact Email', objectType: 'contact', direction: 'bidirectional', sfField: 'Email', exchangeField: 'EmailAddresses[0].Address', isRequired: false, isActive: true, conflictStrategy: 'sf_wins' },
    { id: 'mr-013', name: 'Contact Phone', objectType: 'contact', direction: 'bidirectional', sfField: 'Phone', exchangeField: 'BusinessPhones[0]', isRequired: false, isActive: true, conflictStrategy: 'sf_wins' },
    { id: 'mr-014', name: 'Contact Company', objectType: 'contact', direction: 'bidirectional', sfField: 'Account.Name', exchangeField: 'CompanyName', isRequired: false, isActive: false, conflictStrategy: 'sf_wins' },
  ]);

  // ─── Sync Jobs ───────────────────────────────────────────────────
  syncJobs = signal<SyncJob[]>([
    { id: 'job-001', objectType: 'contact', direction: 'SF → Exchange', status: 'running', recordsTotal: 15420, recordsProcessed: 9847, recordsFailed: 12, startedAt: new Date(Date.now() - 900000) },
    { id: 'job-002', objectType: 'calendar', direction: 'Exchange → SF', status: 'completed', recordsTotal: 3201, recordsProcessed: 3201, recordsFailed: 0, startedAt: new Date(Date.now() - 7200000), completedAt: new Date(Date.now() - 6500000) },
    { id: 'job-003', objectType: 'task', direction: 'Bidirectional', status: 'failed', recordsTotal: 892, recordsProcessed: 211, recordsFailed: 681, startedAt: new Date(Date.now() - 3600000), error: 'Exchange EWS auth token expired — refresh failed' },
    { id: 'job-004', objectType: 'email', direction: 'SF → Exchange', status: 'pending', recordsTotal: 48200, recordsProcessed: 0, recordsFailed: 0, startedAt: new Date(Date.now() - 60000) },
  ]);

  // ─── Queue Metrics ───────────────────────────────────────────────
  queueMetrics = signal<QueueMetric[]>([
    { objectType: 'calendar', depth: 189,   maxDepth: 5000, processingRate: 420, errorRate: 0.2, color: '#00c8ff' },
    { objectType: 'email',    depth: 1823,  maxDepth: 5000, processingRate: 1240, errorRate: 0.8, color: '#4f8fff' },
    { objectType: 'task',     depth: 223,   maxDepth: 5000, processingRate: 380, errorRate: 0.1, color: '#00e59b' },
    { objectType: 'contact',  depth: 1247,  maxDepth: 5000, processingRate: 890, errorRate: 1.2, color: '#a259ff' },
    { objectType: 'dlq',      depth: 3,     maxDepth: 100,  processingRate: 0,   errorRate: 100, color: '#ff4560' },
  ]);

  // ─── Alert Rules ─────────────────────────────────────────────────
  alertRules = signal<AlertRule[]>([
    { id: 'al-001', name: 'Queue depth high', condition: 'queue.depth > 1000', threshold: 1000, severity: 'P3', channel: 'slack', isActive: true },
    { id: 'al-002', name: 'Queue depth critical', condition: 'queue.depth > 5000', threshold: 5000, severity: 'P2', channel: 'pagerduty', isActive: true },
    { id: 'al-003', name: 'DLQ any message', condition: 'dlq.depth > 0', threshold: 1, severity: 'P2', channel: 'pagerduty', isActive: true },
    { id: 'al-004', name: 'Worker pod crash', condition: 'pods.running < pods.desired', threshold: 1, severity: 'P1', channel: 'pagerduty', isActive: true },
    { id: 'al-005', name: 'Sync lag > 60s', condition: 'sync.lag_seconds > 60', threshold: 60, severity: 'P2', channel: 'opsgenie', isActive: true },
    { id: 'al-006', name: 'Error rate > 1%', condition: 'errors.rate_pct > 1', threshold: 1, severity: 'P2', channel: 'email', isActive: false },
    { id: 'al-007', name: 'SF API quota 80%', condition: 'sf.api_usage_pct > 80', threshold: 80, severity: 'P3', channel: 'slack', isActive: true },
    { id: 'al-008', name: 'Token expiry < 24h', condition: 'token.expiry_hours < 24', threshold: 24, severity: 'P3', channel: 'email', isActive: true },
  ]);

  // ─── CRUD operations ─────────────────────────────────────────────
  saveSfOrg(org: SalesforceOrg) {
    this.sfOrgs.update(orgs => {
      const idx = orgs.findIndex(o => o.id === org.id);
      if (idx >= 0) { const n = [...orgs]; n[idx] = org; return n; }
      return [...orgs, { ...org, id: 'sf-' + Date.now(), createdAt: new Date() }];
    });
  }

  deleteSfOrg(id: string) {
    this.sfOrgs.update(orgs => orgs.filter(o => o.id !== id));
  }

  saveExchangeConfig(cfg: ExchangeConfig) {
    this.exchangeConfigs.update(cfgs => {
      const idx = cfgs.findIndex(c => c.id === cfg.id);
      if (idx >= 0) { const n = [...cfgs]; n[idx] = cfg; return n; }
      return [...cfgs, { ...cfg, id: 'ex-' + Date.now(), createdAt: new Date() }];
    });
  }

  deleteExchangeConfig(id: string) {
    this.exchangeConfigs.update(cfgs => cfgs.filter(c => c.id !== id));
  }

  saveMappingRule(rule: MappingRule) {
    this.mappingRules.update(rules => {
      const idx = rules.findIndex(r => r.id === rule.id);
      if (idx >= 0) { const n = [...rules]; n[idx] = rule; return n; }
      return [...rules, { ...rule, id: 'mr-' + Date.now() }];
    });
  }

  deleteMappingRule(id: string) {
    this.mappingRules.update(rules => rules.filter(r => r.id !== id));
  }

  toggleMappingRule(id: string) {
    this.mappingRules.update(rules =>
      rules.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r)
    );
  }

  saveAlertRule(rule: AlertRule) {
    this.alertRules.update(rules => {
      const idx = rules.findIndex(r => r.id === rule.id);
      if (idx >= 0) { const n = [...rules]; n[idx] = rule; return n; }
      return [...rules, { ...rule, id: 'al-' + Date.now() }];
    });
  }

  toggleAlertRule(id: string) {
    this.alertRules.update(rules =>
      rules.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r)
    );
  }
}
