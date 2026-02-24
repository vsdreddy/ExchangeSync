import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle mono">Global sync configuration, retry policies, API keys</p>
        </div>
        <button class="btn btn--primary" (click)="saveAll()">✓ Save All Settings</button>
      </div>

      <div class="alert alert--success" *ngIf="saved()">
        <span class="alert__icon">✓</span>
        <div>Settings saved successfully. Changes will take effect within 60 seconds.</div>
      </div>

      <div class="settings-grid">
        <!-- Left column -->
        <div class="settings-col">

          <!-- Sync Engine -->
          <div class="card settings-section">
            <div class="section-title">Sync Engine</div>
            <div class="form-group">
              <label>Default Sync Direction</label>
              <select class="form-control" [(ngModel)]="settings.syncDirection">
                <option value="bidirectional">Bidirectional (recommended)</option>
                <option value="sf_to_exchange">Salesforce → Exchange only</option>
                <option value="exchange_to_sf">Exchange → Salesforce only</option>
              </select>
            </div>
            <div class="form-group">
              <label>Polling Interval (fallback, seconds)</label>
              <input class="form-control" type="number" [(ngModel)]="settings.pollingInterval" min="10" max="3600">
            </div>
            <div class="form-group">
              <label>Batch Size (records per worker cycle)</label>
              <input class="form-control" type="number" [(ngModel)]="settings.batchSize" min="10" max="1000">
            </div>
            <div class="form-group">
              <label>Conflict Resolution Default</label>
              <select class="form-control" [(ngModel)]="settings.conflictDefault">
                <option value="last_write_wins">Last Write Wins</option>
                <option value="sf_wins">Salesforce Always Wins</option>
                <option value="exchange_wins">Exchange Always Wins</option>
              </select>
            </div>
            <div class="toggle-setting">
              <div>
                <div class="ts-title">Enable Delta Sync</div>
                <div class="ts-sub">Only sync records changed since last run (uses SF lastModifiedDate / Exchange changeKey)</div>
              </div>
              <label class="toggle">
                <input type="checkbox" [(ngModel)]="settings.enableDelta">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
            <div class="toggle-setting">
              <div>
                <div class="ts-title">Dry Run Mode</div>
                <div class="ts-sub">Process changes but do not write. Useful for testing mapping rules without side effects.</div>
              </div>
              <label class="toggle">
                <input type="checkbox" [(ngModel)]="settings.dryRun">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
          </div>

          <!-- Retry Policy -->
          <div class="card settings-section">
            <div class="section-title">Retry & Error Handling</div>
            <div class="grid-2" style="margin-bottom:16px">
              <div class="form-group">
                <label>Max Retry Attempts</label>
                <input class="form-control" type="number" [(ngModel)]="settings.maxRetries" min="1" max="10">
              </div>
              <div class="form-group">
                <label>Retry Backoff Strategy</label>
                <select class="form-control" [(ngModel)]="settings.retryStrategy">
                  <option value="exponential">Exponential Backoff</option>
                  <option value="linear">Linear</option>
                  <option value="fixed">Fixed Interval</option>
                </select>
              </div>
            </div>
            <div class="retry-timeline">
              <div class="rt-label mono">Retry Schedule (exponential)</div>
              <div class="rt-steps">
                <div class="rt-step">
                  <div class="rt-num">1st</div>
                  <div class="rt-time">30s</div>
                </div>
                <div class="rt-arrow">→</div>
                <div class="rt-step">
                  <div class="rt-num">2nd</div>
                  <div class="rt-time">5m</div>
                </div>
                <div class="rt-arrow">→</div>
                <div class="rt-step">
                  <div class="rt-num">3rd</div>
                  <div class="rt-time">30m</div>
                </div>
                <div class="rt-arrow">→</div>
                <div class="rt-step" style="border-color:rgba(255,69,96,0.4);color:var(--danger)">
                  <div class="rt-num">DLQ</div>
                  <div class="rt-time">manual</div>
                </div>
              </div>
            </div>
            <div class="toggle-setting" style="margin-top:12px">
              <div>
                <div class="ts-title">Auto-Requeue DLQ on Error Fix</div>
                <div class="ts-sub">When error condition is resolved (e.g. auth renewed), automatically requeue DLQ items.</div>
              </div>
              <label class="toggle">
                <input type="checkbox" [(ngModel)]="settings.autoRequeue">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
          </div>

        </div>

        <!-- Right column -->
        <div class="settings-col">

          <!-- API Keys & Secrets -->
          <div class="card settings-section">
            <div class="section-title">Infrastructure & API Keys</div>
            <div class="alert alert--info" style="margin-bottom:16px">
              <span class="alert__icon">🔒</span>
              <div>API keys are encrypted at rest using AES-256-GCM. Values shown here are masked. Use your secrets manager (Vault / AWS Secrets Manager / Azure Key Vault) for production.</div>
            </div>
            <div class="form-group">
              <label>Message Broker (Queue)</label>
              <select class="form-control" [(ngModel)]="settings.queueProvider">
                <option value="sqs">AWS SQS</option>
                <option value="servicebus">Azure Service Bus</option>
                <option value="rabbitmq">RabbitMQ</option>
                <option value="kafka">Apache Kafka</option>
              </select>
            </div>
            <div class="form-group">
              <label>Queue Connection String / ARN</label>
              <input class="form-control mono" type="password" [(ngModel)]="settings.queueDsn" placeholder="arn:aws:sqs:us-east-1:...">
            </div>
            <div class="form-group">
              <label>Redis URL (idempotency / state)</label>
              <input class="form-control mono" type="password" [(ngModel)]="settings.redisUrl" placeholder="rediss://default:****@hostname:6379">
            </div>
            <div class="form-group">
              <label>Audit DB (PostgreSQL)</label>
              <input class="form-control mono" type="password" [(ngModel)]="settings.dbUrl" placeholder="postgresql://user:****@hostname/sync_audit">
            </div>
            <div class="form-group">
              <label>Secrets Manager</label>
              <select class="form-control" [(ngModel)]="settings.secretsBackend">
                <option value="vault">HashiCorp Vault</option>
                <option value="aws_secrets">AWS Secrets Manager</option>
                <option value="azure_kv">Azure Key Vault</option>
                <option value="env">Environment Variables (dev only)</option>
              </select>
            </div>
          </div>

          <!-- Observability -->
          <div class="card settings-section">
            <div class="section-title">Observability & Logging</div>
            <div class="form-group">
              <label>Log Level</label>
              <select class="form-control" [(ngModel)]="settings.logLevel">
                <option value="debug">DEBUG</option>
                <option value="info">INFO</option>
                <option value="warn">WARN</option>
                <option value="error">ERROR</option>
              </select>
            </div>
            <div class="form-group">
              <label>Log Format</label>
              <select class="form-control" [(ngModel)]="settings.logFormat">
                <option value="json">JSON (Structured — ELK)</option>
                <option value="text">Plain Text</option>
              </select>
            </div>
            <div class="toggle-setting">
              <div>
                <div class="ts-title">Distributed Tracing (Jaeger / OTEL)</div>
                <div class="ts-sub">Emit OpenTelemetry spans for every sync event — enables full end-to-end trace from SF → queue → transform → Exchange.</div>
              </div>
              <label class="toggle">
                <input type="checkbox" [(ngModel)]="settings.tracing">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
            <div class="form-group" *ngIf="settings.tracing" style="margin-top:12px">
              <label>OTLP Collector Endpoint</label>
              <input class="form-control mono" [(ngModel)]="settings.otlpEndpoint" placeholder="http://jaeger:4317">
            </div>
            <div class="toggle-setting">
              <div>
                <div class="ts-title">Prometheus Metrics Export</div>
                <div class="ts-sub">Expose /metrics endpoint for Prometheus scraping (queue depths, latency histograms, error rates).</div>
              </div>
              <label class="toggle">
                <input type="checkbox" [(ngModel)]="settings.prometheus">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
    .page-title { font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; }
    .page-subtitle { font-size: 11px; color: var(--text3); margin-top: 2px; }

    .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .settings-col { display: flex; flex-direction: column; gap: 16px; }
    .settings-section { padding: 20px; }

    .toggle-setting { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 12px 0; border-top: 1px solid var(--border); }
    .ts-title { font-size: 13px; font-weight: 500; margin-bottom: 3px; }
    .ts-sub { font-size: 11px; color: var(--text3); line-height: 1.5; }

    .retry-timeline { background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 16px; }
    .rt-label { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 10px; }
    .rt-steps { display: flex; align-items: center; gap: 8px; }
    .rt-step { background: var(--surface3); border: 1px solid var(--border2); border-radius: 6px; padding: 6px 10px; text-align: center; }
    .rt-num { font-size: 10px; color: var(--text3); font-family: 'DM Mono', monospace; }
    .rt-time { font-size: 13px; font-weight: 600; color: var(--accent2); font-family: 'DM Mono', monospace; }
    .rt-arrow { color: var(--text3); font-size: 12px; }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

    @media (max-width: 900px) { .settings-grid { grid-template-columns: 1fr; } }
  `]
})
export class SettingsComponent {
  saved = signal(false);

  settings = {
    syncDirection: 'bidirectional',
    pollingInterval: 60,
    batchSize: 200,
    conflictDefault: 'last_write_wins',
    enableDelta: true,
    dryRun: false,
    maxRetries: 3,
    retryStrategy: 'exponential',
    autoRequeue: true,
    queueProvider: 'sqs',
    queueDsn: '',
    redisUrl: '',
    dbUrl: '',
    secretsBackend: 'vault',
    logLevel: 'info',
    logFormat: 'json',
    tracing: true,
    otlpEndpoint: 'http://jaeger:4317',
    prometheus: true,
  };

  setTimeout = window.setTimeout.bind(window);

  saveAll() {
    this.saved.set(true);
    window.setTimeout(() => this.saved.set(false), 3000);
  }
}
