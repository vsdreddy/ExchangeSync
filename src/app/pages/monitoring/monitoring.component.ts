import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { AlertRule } from '../../core/models';

@Component({
  selector: 'app-monitoring',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">Monitoring & Alerts</h1>
          <p class="page-subtitle mono">Queue depth, jobs, DLQ, alerting rules</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn--ghost btn--sm">↻ Refresh</button>
          <button class="btn btn--danger btn--sm" *ngIf="dlqCount() > 0">⚠ Replay DLQ ({{ dlqCount() }})</button>
        </div>
      </div>

      <!-- Alert banners -->
      <div class="alert alert--error" *ngIf="dlqCount() > 0">
        <span class="alert__icon">⚠</span>
        <div><strong>{{ dlqCount() }} items in Dead Letter Queue.</strong> These messages failed all retry attempts. Review and requeue or discard.</div>
      </div>
      <div class="alert alert--warn">
        <span class="alert__icon">⚡</span>
        <div>Contact sync queue elevated: 1,247 messages (threshold: 1,000). Worker auto-scaling triggered.</div>
      </div>

      <div class="tab-bar">
        <button class="tab" [class.active]="activeTab()==='queues'"   (click)="activeTab.set('queues')">Queue Dashboard</button>
        <button class="tab" [class.active]="activeTab()==='jobs'"     (click)="activeTab.set('jobs')">Sync Jobs</button>
        <button class="tab" [class.active]="activeTab()==='alerts'"   (click)="activeTab.set('alerts')">Alert Rules</button>
        <button class="tab" [class.active]="activeTab()==='dlq'"      (click)="activeTab.set('dlq')">
          DLQ
          <span *ngIf="dlqCount() > 0" style="background:var(--danger);color:#fff;font-size:10px;padding:1px 5px;border-radius:8px;margin-left:5px">{{ dlqCount() }}</span>
        </button>
      </div>

      <!-- ─── QUEUE DASHBOARD ─── -->
      <div *ngIf="activeTab() === 'queues'">
        <div class="grid-4" style="margin-bottom:20px">
          <div class="metric-tile cyan">
            <div class="tile-label">Total Queue Depth</div>
            <div class="tile-value">{{ totalDepth() | number }}</div>
            <div class="tile-sub">across all queues</div>
          </div>
          <div class="metric-tile blue">
            <div class="tile-label">Processing Rate</div>
            <div class="tile-value">2,930</div>
            <div class="tile-sub">messages / min</div>
          </div>
          <div class="metric-tile green">
            <div class="tile-label">Active Workers</div>
            <div class="tile-value">8 / 20</div>
            <div class="tile-sub">HPA max: 20 pods</div>
          </div>
          <div [class]="'metric-tile ' + (dlqCount() > 0 ? 'red' : 'green')">
            <div class="tile-label">Dead Letter Queue</div>
            <div class="tile-value">{{ dlqCount() }}</div>
            <div class="tile-sub">{{ dlqCount() > 0 ? 'needs review' : 'all clear' }}</div>
          </div>
        </div>

        <div class="card">
          <div class="card__header">
            <h3>Queue Depths by Object Type</h3>
            <span class="badge badge--active">Live</span>
          </div>
          <div class="queue-rows">
            <div *ngFor="let q of ds.queueMetrics()" class="queue-row-full">
              <div class="qr-header">
                <div class="qr-name">
                  <span [class]="'chip chip--' + getQueueColor(q.objectType)" style="margin-right:8px">{{ q.objectType | titlecase }}</span>
                </div>
                <div class="qr-stats mono">
                  <span style="color:var(--text2)">{{ q.depth | number }} / {{ q.maxDepth | number }}</span>
                  <span style="margin-left:12px;color:var(--text3)">{{ q.processingRate }}/min</span>
                  <span style="margin-left:12px" [style.color]="q.errorRate > 1 ? 'var(--danger)' : 'var(--text3)'">err: {{ q.errorRate }}%</span>
                </div>
              </div>
              <div class="progress-bar" style="margin:8px 0;height:8px">
                <div class="fill" [style.width.%]="(q.depth / q.maxDepth) * 100" [style.background]="q.color"></div>
              </div>
              <div class="qr-threshold">
                <span class="mono" style="font-size:10px;color:var(--text3)">Warn: 1,000</span>
                <span class="mono" style="font-size:10px;color:var(--text3)">Critical: 5,000</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ─── SYNC JOBS ─── -->
      <div *ngIf="activeTab() === 'jobs'">
        <div class="card" style="padding:0">
          <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between">
            <h3 style="font-size:15px;font-weight:600">Sync Job History</h3>
            <button class="btn btn--primary btn--sm">▶ Start New Job</button>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Object</th>
                <th>Direction</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Records</th>
                <th>Started</th>
                <th>Duration</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let job of ds.syncJobs()">
                <td class="mono" style="font-size:11px;color:var(--text3)">{{ job.id }}</td>
                <td><span [class]="'chip chip--' + getObjColor(job.objectType)">{{ job.objectType }}</span></td>
                <td class="mono" style="font-size:12px">{{ job.direction }}</td>
                <td><span [class]="'badge badge--' + statusClass(job.status)">{{ job.status }}</span></td>
                <td style="width:140px">
                  <div class="progress-bar">
                    <div class="fill" [style.width.%]="job.recordsTotal > 0 ? (job.recordsProcessed / job.recordsTotal) * 100 : 0"
                      [style.background]="job.status === 'failed' ? 'var(--danger)' : 'linear-gradient(90deg,var(--accent2),var(--accent))'"></div>
                  </div>
                  <div class="mono" style="font-size:10px;color:var(--text3);margin-top:2px">
                    {{ job.recordsTotal > 0 ? ((job.recordsProcessed / job.recordsTotal) * 100 | number:'1.0-0') : 0 }}%
                  </div>
                </td>
                <td class="mono" style="font-size:11px">
                  <span>{{ job.recordsProcessed | number }}</span>
                  <span style="color:var(--text3)"> / {{ job.recordsTotal | number }}</span>
                  <span *ngIf="job.recordsFailed > 0" style="color:var(--danger);display:block;font-size:10px">✗ {{ job.recordsFailed }} failed</span>
                </td>
                <td class="mono" style="font-size:11px;color:var(--text3)">{{ job.startedAt | date:'HH:mm' }}</td>
                <td class="mono" style="font-size:11px;color:var(--text3)">
                  {{ job.completedAt ? getDuration(job.startedAt, job.completedAt) : 'Running...' }}
                </td>
                <td>
                  <div style="display:flex;gap:4px">
                    <button *ngIf="job.status === 'failed'" class="btn btn--ghost btn--icon btn--sm" title="Retry">↻</button>
                    <button class="btn btn--ghost btn--icon btn--sm" title="View logs">≡</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div *ngFor="let job of ds.syncJobs()">
          <div *ngIf="job.error" class="alert alert--error" style="margin-top:8px">
            <span class="alert__icon">⚠</span>
            <div><strong>{{ job.id }}:</strong> {{ job.error }}</div>
          </div>
        </div>
      </div>

      <!-- ─── ALERT RULES ─── -->
      <div *ngIf="activeTab() === 'alerts'">
        <div class="alerts-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          <div>
            <div style="font-size:15px;font-weight:600">PagerDuty / OpsGenie Alert Rules</div>
            <div style="font-size:11px;color:var(--text3);margin-top:2px" class="mono">{{ activeRuleCount() }} active rules</div>
          </div>
          <button class="btn btn--primary btn--sm" (click)="openAlertForm()">+ Add Rule</button>
        </div>

        <div class="alert-rules-list">
          <div *ngFor="let rule of ds.alertRules()" class="alert-rule-card" [class.inactive]="!rule.isActive">
            <div class="ar-left">
              <label class="toggle">
                <input type="checkbox" [checked]="rule.isActive" (change)="ds.toggleAlertRule(rule.id)">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
            <div class="ar-main">
              <div class="ar-name">{{ rule.name }}</div>
              <div class="ar-condition mono">{{ rule.condition }}</div>
            </div>
            <div class="ar-meta">
              <span [class]="'badge badge--' + severityClass(rule.severity)">{{ rule.severity }}</span>
              <span class="chip chip--{{ channelColor(rule.channel) }}" style="font-size:10px">{{ rule.channel }}</span>
              <span class="mono" style="font-size:11px;color:var(--text3)">{{ rule.threshold }}</span>
            </div>
            <div class="ar-actions">
              <button class="btn btn--ghost btn--icon btn--sm" (click)="editAlert(rule)">✎</button>
            </div>
          </div>
        </div>

        <!-- Alert form modal -->
        <div class="modal-overlay" *ngIf="showAlertForm()" (click)="showAlertForm.set(false)">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal__header">
              <h2>{{ editingAlert() ? 'Edit' : 'Add' }} Alert Rule</h2>
              <button class="btn btn--ghost btn--icon" (click)="showAlertForm.set(false)">✕</button>
            </div>
            <div class="modal__body">
              <div class="form-group">
                <label>Rule Name *</label>
                <input class="form-control" [(ngModel)]="alertForm.name" placeholder="e.g. Queue depth high">
              </div>
              <div class="form-group">
                <label>Condition Expression</label>
                <input class="form-control mono" [(ngModel)]="alertForm.condition" placeholder="e.g. queue.depth > 1000">
              </div>
              <div class="grid-3">
                <div class="form-group">
                  <label>Threshold</label>
                  <input class="form-control" type="number" [(ngModel)]="alertForm.threshold">
                </div>
                <div class="form-group">
                  <label>Severity</label>
                  <select class="form-control" [(ngModel)]="alertForm.severity">
                    <option value="P1">P1 — Critical</option>
                    <option value="P2">P2 — High</option>
                    <option value="P3">P3 — Medium</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Notification Channel</label>
                  <select class="form-control" [(ngModel)]="alertForm.channel">
                    <option value="pagerduty">PagerDuty</option>
                    <option value="opsgenie">OpsGenie</option>
                    <option value="slack">Slack</option>
                    <option value="email">Email</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="modal__footer">
              <button class="btn btn--ghost" (click)="showAlertForm.set(false)">Cancel</button>
              <button class="btn btn--primary" (click)="saveAlert()">{{ editingAlert() ? '✓ Save' : '+ Add' }}</button>
            </div>
          </div>
        </div>
      </div>

      <!-- ─── DLQ ─── -->
      <div *ngIf="activeTab() === 'dlq'">
        <div *ngIf="dlqCount() === 0" class="empty-dlq">
          <div class="empty-icon">✓</div>
          <div class="empty-title">Dead Letter Queue is empty</div>
          <div class="empty-sub">All messages processed successfully</div>
        </div>

        <div *ngIf="dlqCount() > 0">
          <div class="card" style="padding:0">
            <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between">
              <h3>Dead Letter Queue — {{ dlqCount() }} items</h3>
              <div style="display:flex;gap:8px">
                <button class="btn btn--ghost btn--sm">Discard All</button>
                <button class="btn btn--primary btn--sm">↻ Replay All</button>
              </div>
            </div>
            <div *ngFor="let item of dlqItems" class="dlq-item">
              <div class="dlq-header">
                <span [class]="'chip chip--' + getObjColor(item.objectType)">{{ item.objectType }}</span>
                <span class="mono" style="font-size:11px;color:var(--text3)">{{ item.id }}</span>
                <span class="mono" style="font-size:11px;color:var(--text3)">{{ item.timestamp | date:'MMM d HH:mm:ss' }}</span>
                <span class="badge badge--error">{{ item.attempts }} attempts</span>
              </div>
              <div class="dlq-error">{{ item.error }}</div>
              <div class="dlq-payload mono">{{ item.payload }}</div>
              <div class="dlq-actions">
                <button class="btn btn--ghost btn--sm">↻ Retry</button>
                <button class="btn btn--ghost btn--sm">📋 View Payload</button>
                <button class="btn btn--danger btn--sm">✕ Discard</button>
              </div>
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

    .queue-rows { display: flex; flex-direction: column; gap: 16px; }
    .queue-row-full { }
    .qr-header { display: flex; align-items: center; justify-content: space-between; }
    .qr-name { display: flex; align-items: center; }
    .qr-stats { font-size: 12px; }
    .qr-threshold { display: flex; justify-content: space-between; }

    .alert-rules-list { display: flex; flex-direction: column; gap: 8px; }
    .alert-rule-card { display: flex; align-items: center; gap: 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 12px 16px; transition: border-color 0.2s; &:hover { border-color: var(--border2); } &.inactive { opacity: 0.5; } }
    .ar-left { flex-shrink: 0; }
    .ar-main { flex: 1; }
    .ar-name { font-size: 13px; font-weight: 500; margin-bottom: 3px; }
    .ar-condition { font-size: 11px; color: var(--text3); }
    .ar-meta { display: flex; align-items: center; gap: 8px; }
    .ar-actions { flex-shrink: 0; }

    .empty-dlq { text-align: center; padding: 80px 20px; }
    .empty-icon { font-size: 3rem; color: var(--accent3); margin-bottom: 12px; }
    .empty-title { font-size: 18px; font-weight: 600; margin-bottom: 6px; }
    .empty-sub { font-size: 13px; color: var(--text3); }

    .dlq-item { padding: 16px 20px; border-bottom: 1px solid var(--border); &:last-child { border-bottom: none; } }
    .dlq-header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .dlq-error { font-size: 12px; color: var(--danger); margin-bottom: 8px; background: rgba(255,69,96,0.08); padding: 6px 10px; border-radius: 6px; }
    .dlq-payload { font-size: 10px; color: var(--text3); background: var(--surface2); padding: 6px 10px; border-radius: 6px; margin-bottom: 8px; white-space: pre-wrap; max-height: 60px; overflow: hidden; }
    .dlq-actions { display: flex; gap: 6px; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); width: 100%; max-width: 560px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 24px 80px rgba(0,0,0,0.6); }
    .modal__header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); h2 { font-size: 16px; font-weight: 700; } }
    .modal__body { flex: 1; overflow-y: auto; padding: 24px; }
    .modal__footer { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 24px; border-top: 1px solid var(--border); }

    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
  `]
})
export class MonitoringComponent {
  activeTab    = signal<'queues'|'jobs'|'alerts'|'dlq'>('queues');
  showAlertForm = signal(false);
  editingAlert  = signal(false);
  alertForm: Partial<AlertRule> = {};

  dlqItems = [
    { id: 'dlq-001', objectType: 'calendar', error: 'EWS CreateItem failed: The mailbox "sync@example.com" is full (quota exceeded)', payload: '{"sfId":"00U1234","subject":"Q4 Review","start":"2025-11-01T10:00:00Z"}', attempts: 3, timestamp: new Date(Date.now() - 7200000) },
    { id: 'dlq-002', objectType: 'calendar', error: 'Exchange auth token expired during retry — refresh endpoint returned 401', payload: '{"sfId":"00U1235","subject":"Client Call","start":"2025-11-02T14:00:00Z"}', attempts: 3, timestamp: new Date(Date.now() - 3600000) },
    { id: 'dlq-003', objectType: 'calendar', error: 'Field validation failed: EndDateTime is before StartDateTime after RRULE expansion', payload: '{"sfId":"00U1236","subject":"Weekly Standup","isRecurrence":true}', attempts: 3, timestamp: new Date(Date.now() - 900000) },
  ];

  constructor(public ds: DataService) {}

  dlqCount() {
    return this.ds.queueMetrics().find(q => q.objectType === 'dlq')?.depth ?? 0;
  }

  totalDepth() {
    return this.ds.queueMetrics().filter(q => q.objectType !== 'dlq').reduce((s, q) => s + q.depth, 0);
  }

  openAlertForm() {
    this.alertForm = { severity: 'P3', channel: 'slack', isActive: true };
    this.editingAlert.set(false);
    this.showAlertForm.set(true);
  }

  editAlert(rule: AlertRule) {
    this.alertForm = { ...rule };
    this.editingAlert.set(true);
    this.showAlertForm.set(true);
  }

  saveAlert() {
    if (!this.alertForm.name) return;
    this.ds.saveAlertRule(this.alertForm as AlertRule);
    this.showAlertForm.set(false);
  }

  activeRuleCount() {
    return this.ds.alertRules().filter(r => r.isActive).length;
  }

  getDuration(start: Date, end: Date): string {
    const ms = new Date(end).getTime() - new Date(start).getTime();
    const mins = Math.floor(ms / 60000);
    return mins > 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  }

  getObjColor(t: string) { return { calendar:'cyan', email:'blue', task:'green', contact:'purple' }[t] ?? ''; }
  getQueueColor(t: string) { return { calendar:'cyan', email:'blue', task:'green', contact:'purple', dlq:'' }[t] ?? ''; }
  statusClass(s: string) { return { active:'active', running:'active', completed:'info', pending:'warn', failed:'error', retrying:'warn' }[s] ?? 'inactive'; }
  severityClass(s: string) { return { P1:'error', P2:'warn', P3:'info' }[s] ?? 'inactive'; }
  channelColor(c: string) { return { pagerduty:'purple', opsgenie:'orange', slack:'blue', email:'green' }[c] ?? ''; }
}
