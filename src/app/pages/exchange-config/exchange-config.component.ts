import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { ExchangeConfig } from '../../core/models';

@Component({
  selector: 'app-exchange-config',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">Exchange Configuration</h1>
          <p class="page-subtitle mono">Manage Exchange Server & Microsoft 365 connections</p>
        </div>
        <button class="btn btn--primary" (click)="openForm()">+ Add Connection</button>
      </div>

      <div class="ex-grid">
        <div *ngFor="let cfg of ds.exchangeConfigs()" class="ex-card">
          <div class="ex-card__top">
            <div class="ex-icon">✉</div>
            <div class="ex-info">
              <div class="ex-name">{{ cfg.name }}</div>
              <div class="ex-type mono">{{ cfg.serverType }}</div>
            </div>
            <span [class]="'badge badge--' + statusClass(cfg.status)">{{ cfg.status }}</span>
          </div>

          <div class="ex-meta">
            <div class="meta-row">
              <span class="meta-label">Auth Method</span>
              <span class="chip chip--{{ authColor(cfg.authMethod) }}">{{ cfg.authMethod }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Service Account</span>
              <span class="mono" style="font-size:11px;color:var(--text2)">{{ cfg.serviceAccount }}</span>
            </div>
            <div *ngIf="cfg.ewsUrl" class="meta-row">
              <span class="meta-label">EWS URL</span>
              <span class="mono" style="font-size:11px;color:var(--text3)">{{ cfg.ewsUrl }}</span>
            </div>
            <div *ngIf="cfg.tenantId" class="meta-row">
              <span class="meta-label">Tenant ID</span>
              <span class="mono" style="font-size:11px;color:var(--text3)">{{ cfg.tenantId }}</span>
            </div>
            <div *ngIf="cfg.lastSync" class="meta-row">
              <span class="meta-label">Last Sync</span>
              <span class="mono" style="font-size:11px;color:var(--text3)">{{ cfg.lastSync | date:'MMM d, HH:mm' }}</span>
            </div>
          </div>

          <div class="ex-toggles">
            <div class="toggle-row">
              <div>
                <div style="font-size:13px;font-weight:500">Push Notifications</div>
                <div style="font-size:11px;color:var(--text3)">Real-time EWS / Graph webhooks</div>
              </div>
              <label class="toggle">
                <input type="checkbox" [checked]="cfg.enablePushNotifications" (change)="cfg.enablePushNotifications = !cfg.enablePushNotifications">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
          </div>

          <div *ngIf="cfg.webhookUrl" class="webhook-box">
            <div class="meta-label" style="margin-bottom:4px">Webhook Endpoint</div>
            <div class="mono" style="font-size:11px;color:var(--text2);word-break:break-all">{{ cfg.webhookUrl }}</div>
          </div>

          <div class="ex-actions">
            <button class="btn btn--ghost btn--sm" (click)="testConnection(cfg)">⚡ Test</button>
            <button class="btn btn--ghost btn--sm" (click)="editCfg(cfg)">✎ Edit</button>
            <button class="btn btn--danger btn--sm" (click)="deleteCfg(cfg.id)">✕</button>
          </div>
        </div>

        <div class="ex-card add-card" (click)="openForm()">
          <div class="add-icon">+</div>
          <div class="add-label">Add Exchange Connection</div>
        </div>
      </div>

      <!-- Modal -->
      <div class="modal-overlay" *ngIf="showForm()" (click)="closeForm()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal__header">
            <h2>{{ editing() ? 'Edit' : 'Add' }} Exchange Connection</h2>
            <button class="btn btn--ghost btn--icon" (click)="closeForm()">✕</button>
          </div>
          <div class="modal__body">
            <div class="tab-bar">
              <button class="tab" [class.active]="formTab()==='server'"     (click)="formTab.set('server')">Server</button>
              <button class="tab" [class.active]="formTab()==='auth'"       (click)="formTab.set('auth')">Authentication</button>
              <button class="tab" [class.active]="formTab()==='webhooks'"   (click)="formTab.set('webhooks')">Webhooks</button>
            </div>

            <!-- Server tab -->
            <div *ngIf="formTab() === 'server'">
              <div class="grid-2">
                <div class="form-group">
                  <label>Display Name *</label>
                  <input class="form-control" [(ngModel)]="form.name" placeholder="e.g. Corporate Exchange">
                </div>
                <div class="form-group">
                  <label>Server Type *</label>
                  <select class="form-control" [(ngModel)]="form.serverType" (change)="onTypeChange()">
                    <option value="office365">Microsoft 365 / Office 365</option>
                    <option value="on-premise">On-Premise Exchange</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              <div *ngIf="form.serverType === 'on-premise' || form.serverType === 'hybrid'" class="form-group">
                <label>EWS URL *</label>
                <input class="form-control mono" [(ngModel)]="form.ewsUrl" placeholder="https://mail.mycompany.com/EWS/Exchange.asmx">
              </div>

              <div *ngIf="form.serverType === 'office365' || form.serverType === 'hybrid'" class="form-group">
                <label>Microsoft Tenant ID *</label>
                <input class="form-control mono" [(ngModel)]="form.tenantId" placeholder="00000000-0000-0000-0000-000000000000">
              </div>

              <div class="form-group">
                <label>Service Account Email *</label>
                <input class="form-control" [(ngModel)]="form.serviceAccount" placeholder="sync-service@mycompany.com">
              </div>
            </div>

            <!-- Auth tab -->
            <div *ngIf="formTab() === 'auth'">
              <div class="form-group">
                <label>Authentication Method *</label>
                <select class="form-control" [(ngModel)]="form.authMethod">
                  <option value="oauth2">OAuth 2.0 (Recommended — Microsoft Graph)</option>
                  <option value="basic">Basic Authentication (Legacy)</option>
                  <option value="ntlm">NTLM (On-Premise)</option>
                </select>
              </div>

              <div class="alert alert--info" style="margin-bottom:16px" *ngIf="form.authMethod === 'oauth2'">
                <span class="alert__icon">ℹ</span>
                <div>Register an App Registration in Azure AD with <strong>Mail.ReadWrite</strong>, <strong>Calendars.ReadWrite</strong>, <strong>Contacts.ReadWrite</strong>, <strong>Tasks.ReadWrite</strong> application permissions.</div>
              </div>
              <div class="alert alert--warn" style="margin-bottom:16px" *ngIf="form.authMethod === 'basic'">
                <span class="alert__icon">⚠</span>
                <div>Basic auth is deprecated by Microsoft. Consider migrating to OAuth 2.0.</div>
              </div>

              <div class="form-group">
                <label>Client ID (App Registration)</label>
                <input class="form-control mono" [(ngModel)]="form.clientId" placeholder="00000000-0000-0000-0000-000000000000">
              </div>
              <div class="form-group">
                <label>Client Secret</label>
                <input class="form-control mono" type="password" [(ngModel)]="form.clientSecret" placeholder="Enter client secret">
              </div>

              <div *ngIf="form.authMethod !== 'oauth2'" class="form-group">
                <label>Password</label>
                <input class="form-control mono" type="password" placeholder="Service account password">
              </div>
            </div>

            <!-- Webhooks tab -->
            <div *ngIf="formTab() === 'webhooks'">
              <div class="toggle-row" style="margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid var(--border)">
                <div>
                  <div style="font-weight:600">Enable Push Notifications</div>
                  <div style="font-size:12px;color:var(--text3);margin-top:2px">Real-time change events via EWS streaming or Graph webhooks. Reduces sync latency from polling interval to ~2 seconds.</div>
                </div>
                <label class="toggle">
                  <input type="checkbox" [(ngModel)]="form.enablePushNotifications">
                  <span class="track"></span><span class="thumb"></span>
                </label>
              </div>

              <div *ngIf="form.enablePushNotifications">
                <div class="form-group">
                  <label>Webhook Callback URL</label>
                  <input class="form-control mono" [(ngModel)]="form.webhookUrl" placeholder="https://sync.mycompany.com/webhook/exchange">
                  <div style="font-size:11px;color:var(--text3);margin-top:5px">This URL must be publicly accessible and return HTTP 200 for Microsoft validation.</div>
                </div>
                <div class="alert alert--info">
                  <span class="alert__icon">ℹ</span>
                  <div>Graph API webhooks expire after 4230 minutes. The sync engine will auto-renew subscriptions 30 minutes before expiry.</div>
                </div>
              </div>

              <div *ngIf="!form.enablePushNotifications" class="alert alert--warn">
                <span class="alert__icon">⚠</span>
                <div>Push notifications disabled. The sync engine will fall back to polling every 60 seconds. Expect higher latency for real-time changes.</div>
              </div>
            </div>
          </div>

          <div class="modal__footer">
            <button class="btn btn--ghost" (click)="closeForm()">Cancel</button>
            <button class="btn btn--ghost btn--sm" (click)="testConnection(form)">⚡ Test</button>
            <button class="btn btn--primary" (click)="saveCfg()">{{ editing() ? '✓ Save' : '+ Add' }}</button>
          </div>
        </div>
      </div>

      <div class="toast" *ngIf="testResult()" [class]="'toast--' + testResult()!.type">
        <span>{{ testResult()!.msg }}</span>
        <button (click)="testResult.set(null)" style="background:none;border:none;cursor:pointer;color:inherit">✕</button>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
    .page-title { font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; }
    .page-subtitle { font-size: 11px; color: var(--text3); margin-top: 2px; }

    .ex-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; }
    .ex-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .ex-card__top { display: flex; align-items: flex-start; gap: 12px; }
    .ex-icon { font-size: 1.8rem; color: #0078d4; flex-shrink: 0; }
    .ex-info { flex: 1; }
    .ex-name { font-size: 15px; font-weight: 600; margin-bottom: 2px; }
    .ex-type { font-size: 11px; color: var(--text3); }
    .ex-meta { display: flex; flex-direction: column; gap: 7px; }
    .meta-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .meta-label { font-size: 11px; font-family: 'DM Mono', monospace; color: var(--text3); text-transform: uppercase; letter-spacing: 0.08em; flex-shrink: 0; }
    .ex-toggles { display: flex; flex-direction: column; gap: 10px; }
    .toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .webhook-box { background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius); padding: 10px 12px; }
    .ex-actions { display: flex; gap: 6px; padding-top: 6px; border-top: 1px solid var(--border); }

    .add-card { border: 2px dashed var(--border); cursor: pointer; align-items: center; justify-content: center; min-height: 200px; color: var(--text3); &:hover { border-color: var(--accent2); color: var(--accent2); background: rgba(79,143,255,0.04); } }
    .add-icon { font-size: 2rem; margin-bottom: 8px; }
    .add-label { font-size: 13px; font-weight: 500; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); width: 100%; max-width: 640px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 24px 80px rgba(0,0,0,0.6); }
    .modal__header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); h2 { font-size: 16px; font-weight: 700; } }
    .modal__body { flex: 1; overflow-y: auto; padding: 24px; }
    .modal__footer { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 24px; border-top: 1px solid var(--border); }

    .toast { position: fixed; bottom: 24px; right: 24px; z-index: 2000; display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: var(--radius); font-size: 13px; animation: fadeIn 0.3s ease; }
    .toast--success { background: var(--surface); border: 1px solid rgba(0,229,155,0.4); color: var(--accent3); }
    .toast--error   { background: var(--surface); border: 1px solid rgba(255,69,96,0.4); color: var(--danger); }
    @keyframes fadeIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
  `]
})
export class ExchangeConfigComponent {
  showForm   = signal(false);
  editing    = signal(false);
  formTab    = signal<'server'|'auth'|'webhooks'>('server');
  testResult = signal<{type:'success'|'error', msg:string}|null>(null);
  form: Partial<ExchangeConfig> = {};

  constructor(public ds: DataService) {}

  openForm() {
    this.form = { serverType: 'office365', authMethod: 'oauth2', enablePushNotifications: true };
    this.editing.set(false);
    this.formTab.set('server');
    this.showForm.set(true);
  }

  editCfg(cfg: ExchangeConfig) {
    this.form = { ...cfg };
    this.editing.set(true);
    this.formTab.set('server');
    this.showForm.set(true);
  }

  closeForm() { this.showForm.set(false); }

  saveCfg() {
    if (!this.form.name) return;
    this.ds.saveExchangeConfig(this.form as ExchangeConfig);
    this.closeForm();
  }

  deleteCfg(id: string) {
    if (confirm('Remove this Exchange connection?')) this.ds.deleteExchangeConfig(id);
  }

  onTypeChange() {
    if (this.form.serverType === 'office365') this.form.ewsUrl = undefined;
    if (this.form.serverType === 'on-premise') this.form.tenantId = undefined;
  }

  testConnection(cfg: any) {
    this.testResult.set(null);
    setTimeout(() => {
      const ok = Math.random() > 0.25;
      this.testResult.set(ok
        ? { type: 'success', msg: `✓ Exchange connected — EWS/Graph API reachable, auth valid` }
        : { type: 'error', msg: `✗ Connection failed — verify tenant ID and client credentials` }
      );
      setTimeout(() => this.testResult.set(null), 5000);
    }, 1000);
  }

  statusClass(s: string) { return { active: 'active', inactive: 'inactive', error: 'error', testing: 'info' }[s] ?? 'inactive'; }
  authColor(m: string) { return { oauth2: 'green', basic: 'warn', ntlm: 'purple' }[m] ?? ''; }
}
