import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DataService } from '../../core/services/data.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle mono">Sync platform overview · Real-time</p>
        </div>
        <div class="header-actions">
          <button class="btn btn--ghost btn--sm">↻ Refresh</button>
          <button class="btn btn--primary btn--sm">▶ Trigger Full Sync</button>
        </div>
      </div>

      <!-- Alerts -->
      <div *ngIf="dlqAlerts() > 0" class="alert alert--error">
        <span class="alert__icon">⚠</span>
        <div><strong>{{ dlqAlerts() }} items in Dead Letter Queue</strong> — requires manual review.
          <a routerLink="/monitoring" style="color:inherit;margin-left:6px;text-decoration:underline">View DLQ →</a>
        </div>
      </div>

      <!-- KPI tiles -->
      <div class="grid-4" style="margin-bottom:24px">
        <div class="metric-tile cyan">
          <div class="tile-label">Throughput</div>
          <div class="tile-value">24,831</div>
          <div class="tile-sub">messages / hour</div>
        </div>
        <div class="metric-tile blue">
          <div class="tile-label">Avg Latency</div>
          <div class="tile-value">1.4s</div>
          <div class="tile-sub">p95: 3.2s · p99: 8.7s</div>
        </div>
        <div class="metric-tile green">
          <div class="tile-label">Success Rate</div>
          <div class="tile-value">99.92%</div>
          <div class="tile-sub">last 24 hours</div>
        </div>
        <div [class]="'metric-tile ' + (dlqAlerts() > 0 ? 'red' : 'green')">
          <div class="tile-label">Dead Letter Queue</div>
          <div class="tile-value">{{ dlqAlerts() }}</div>
          <div class="tile-sub">{{ dlqAlerts() > 0 ? 'requires attention' : 'all clear' }}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:24px">
        <!-- Queue Depths -->
        <div class="card">
          <div class="card__header">
            <h3>Queue Depths</h3>
            <span class="badge badge--active">Live</span>
          </div>
          <div class="queue-list">
            <div *ngFor="let q of ds.queueMetrics()" class="queue-row">
              <div class="queue-info">
                <span class="queue-name">{{ q.objectType | titlecase }}</span>
                <span class="queue-rate mono" [style.color]="q.errorRate > 1 ? 'var(--danger)' : 'var(--text3)'">
                  {{ q.processingRate }}/min
                </span>
              </div>
              <div class="progress-bar" style="margin:5px 0">
                <div class="fill" [style.width.%]="(q.depth / q.maxDepth) * 100"
                  [style.background]="q.color"></div>
              </div>
              <div class="queue-footer">
                <span class="mono" style="font-size:11px;color:var(--text3)">{{ q.depth | number }} msgs</span>
                <span class="mono" style="font-size:11px" [style.color]="q.errorRate > 1 ? 'var(--danger)' : 'var(--text3)'">
                  err: {{ q.errorRate }}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Active Jobs -->
        <div class="card">
          <div class="card__header">
            <h3>Active Sync Jobs</h3>
            <a routerLink="/monitoring" class="btn btn--ghost btn--sm">View All</a>
          </div>
          <div *ngFor="let job of ds.syncJobs()" class="job-row">
            <div class="job-header">
              <div class="job-name">
                <span class="chip chip--{{ getObjectColor(job.objectType) }}" style="margin-right:6px">{{ job.objectType }}</span>
                {{ job.direction }}
              </div>
              <span [class]="'badge badge--' + getStatusBadge(job.status)">{{ job.status }}</span>
            </div>
            <div *ngIf="job.status === 'running'" class="progress-bar" style="margin:6px 0">
              <div class="fill" [style.width.%]="(job.recordsProcessed / job.recordsTotal) * 100"
                style="background:linear-gradient(90deg,var(--accent2),var(--accent))"></div>
            </div>
            <div class="job-footer mono">
              {{ job.recordsProcessed | number }} / {{ job.recordsTotal | number }}
              <span *ngIf="job.recordsFailed > 0" style="color:var(--danger);margin-left:8px">
                ✗ {{ job.recordsFailed }} failed
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Config overview -->
      <div class="grid-2">
        <div class="card">
          <div class="card__header">
            <h3>Salesforce Orgs</h3>
            <a routerLink="/salesforce" class="btn btn--ghost btn--sm">Manage</a>
          </div>
          <table class="data-table">
            <thead><tr><th>Name</th><th>Environment</th><th>Status</th><th>Last Sync</th></tr></thead>
            <tbody>
              <tr *ngFor="let org of ds.sfOrgs()">
                <td>{{ org.name }}</td>
                <td><span class="chip">{{ org.environment }}</span></td>
                <td><span [class]="'badge badge--' + getStatusBadge(org.status)">{{ org.status }}</span></td>
                <td class="mono" style="color:var(--text3);font-size:11px">{{ org.lastSync | date:'HH:mm' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="card">
          <div class="card__header">
            <h3>Exchange Connections</h3>
            <a routerLink="/exchange" class="btn btn--ghost btn--sm">Manage</a>
          </div>
          <table class="data-table">
            <thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Auth</th></tr></thead>
            <tbody>
              <tr *ngFor="let ex of ds.exchangeConfigs()">
                <td>{{ ex.name }}</td>
                <td><span class="chip">{{ ex.serverType }}</span></td>
                <td><span [class]="'badge badge--' + getStatusBadge(ex.status)">{{ ex.status }}</span></td>
                <td class="mono" style="font-size:11px;color:var(--text3)">{{ ex.authMethod }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
    .page-title { font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; }
    .page-subtitle { font-size: 11px; color: var(--text3); margin-top: 2px; }
    .header-actions { display: flex; gap: 8px; }

    .queue-list { display: flex; flex-direction: column; gap: 12px; }
    .queue-row { }
    .queue-info { display: flex; justify-content: space-between; align-items: center; }
    .queue-name { font-size: 13px; font-weight: 500; }
    .queue-rate { font-size: 11px; }
    .queue-footer { display: flex; justify-content: space-between; }

    .job-row { padding: 10px 0; border-bottom: 1px solid var(--border); &:last-child { border-bottom: none; } }
    .job-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
    .job-name { font-size: 13px; font-weight: 500; display: flex; align-items: center; }
    .job-footer { font-size: 11px; color: var(--text3); }
  `]
})
export class DashboardComponent {
  constructor(public ds: DataService) {}

  dlqAlerts() {
    return this.ds.queueMetrics().find(q => q.objectType === 'dlq')?.depth ?? 0;
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = { active: 'active', running: 'active', completed: 'info', pending: 'warn', failed: 'error', error: 'error', inactive: 'inactive', retrying: 'warn', testing: 'info' };
    return map[status] ?? 'inactive';
  }

  getObjectColor(type: string): string {
    const map: Record<string, string> = { calendar: 'cyan', email: 'blue', task: 'green', contact: 'purple' };
    return map[type] ?? '';
  }
}
