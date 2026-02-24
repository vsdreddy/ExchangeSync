import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { SalesforceOrg } from '../../core/models';

@Component({
  selector: 'app-salesforce-config',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">Salesforce Orgs</h1>
          <p class="page-subtitle mono">Manage connected Salesforce organizations</p>
        </div>
        <button class="btn btn--primary" (click)="openForm()">+ Add Org</button>
      </div>

      <!-- Org cards -->
      <div class="org-grid">
        <div *ngFor="let org of ds.sfOrgs()" class="org-card">
          <div class="org-card__top">
            <div class="org-icon">☁</div>
            <div class="org-info">
              <div class="org-name">{{ org.name }}</div>
              <div class="org-url mono">{{ org.instanceUrl }}</div>
            </div>
            <span [class]="'badge badge--' + statusClass(org.status)">{{ org.status }}</span>
          </div>

          <div class="org-meta">
            <div class="meta-row">
              <span class="meta-label">Environment</span>
              <span class="chip chip--{{ envColor(org.environment) }}">{{ org.environment }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">API Version</span>
              <span class="mono" style="font-size:12px">v{{ org.apiVersion }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Username</span>
              <span class="mono" style="font-size:11px;color:var(--text2)">{{ org.username }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Last Sync</span>
              <span class="mono" style="font-size:11px;color:var(--text3)">{{ org.lastSync | date:'MMM d, HH:mm' }}</span>
            </div>
          </div>

          <div class="org-objects">
            <span class="meta-label" style="display:block;margin-bottom:6px">Synced Objects</span>
            <div style="display:flex;flex-wrap:wrap;gap:5px">
              <span *ngFor="let obj of org.objects" class="chip">{{ obj }}</span>
            </div>
          </div>

          <div class="org-toggles">
            <div class="toggle-row">
              <span>Change Data Capture</span>
              <label class="toggle">
                <input type="checkbox" [checked]="org.enableCDC" (change)="org.enableCDC = !org.enableCDC">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
            <div class="toggle-row">
              <span>Bulk API 2.0</span>
              <label class="toggle">
                <input type="checkbox" [checked]="org.enableBulkApi" (change)="org.enableBulkApi = !org.enableBulkApi">
                <span class="track"></span><span class="thumb"></span>
              </label>
            </div>
          </div>

          <div class="org-actions">
            <button class="btn btn--ghost btn--sm" (click)="testConnection(org)">⚡ Test Connection</button>
            <button class="btn btn--ghost btn--sm" (click)="editOrg(org)">✎ Edit</button>
            <button class="btn btn--danger btn--sm" (click)="deleteOrg(org.id)">✕</button>
          </div>
        </div>

        <!-- Add card placeholder -->
        <div class="org-card add-card" (click)="openForm()">
          <div class="add-icon">+</div>
          <div class="add-label">Connect New Org</div>
        </div>
      </div>

      <!-- Modal / Drawer -->
      <div class="modal-overlay" *ngIf="showForm()" (click)="closeForm()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal__header">
            <h2>{{ editing() ? 'Edit' : 'Add' }} Salesforce Org</h2>
            <button class="btn btn--ghost btn--icon" (click)="closeForm()">✕</button>
          </div>

          <div class="modal__body">
            <div class="tab-bar">
              <button class="tab" [class.active]="formTab() === 'connection'" (click)="formTab.set('connection')">Connection</button>
              <button class="tab" [class.active]="formTab() === 'oauth'"      (click)="formTab.set('oauth')">OAuth / Credentials</button>
              <button class="tab" [class.active]="formTab() === 'objects'"    (click)="formTab.set('objects')">Objects & CDC</button>
            </div>

            <!-- Connection tab -->
            <div *ngIf="formTab() === 'connection'">
              <div class="grid-2">
                <div class="form-group">
                  <label>Display Name *</label>
                  <input class="form-control" [(ngModel)]="form.name" placeholder="e.g. Production Org">
                </div>
                <div class="form-group">
                  <label>Environment *</label>
                  <select class="form-control" [(ngModel)]="form.environment">
                    <option value="production">Production</option>
                    <option value="sandbox">Sandbox</option>
                    <option value="developer">Developer Edition</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label>Instance URL *</label>
                <input class="form-control mono" [(ngModel)]="form.instanceUrl" placeholder="https://mycompany.my.salesforce.com">
              </div>
              <div class="grid-2">
                <div class="form-group">
                  <label>API Version</label>
                  <input class="form-control mono" [(ngModel)]="form.apiVersion" placeholder="59.0">
                </div>
                <div class="form-group">
                  <label>Integration Username</label>
                  <input class="form-control" [(ngModel)]="form.username" placeholder="integration@mycompany.com">
                </div>
              </div>
            </div>

            <!-- OAuth tab -->
            <div *ngIf="formTab() === 'oauth'">
              <div class="alert alert--info" style="margin-bottom:16px">
                <span class="alert__icon">ℹ</span>
                <div>Create a Connected App in Salesforce Setup → App Manager and paste the credentials below. Use OAuth 2.0 JWT Bearer flow for production environments.</div>
              </div>
              <div class="form-group">
                <label>Connected App Client ID *</label>
                <input class="form-control mono" [(ngModel)]="form.clientId" placeholder="3MVG9...">
              </div>
              <div class="form-group">
                <label>Client Secret</label>
                <input class="form-control mono" type="password" [(ngModel)]="form.clientSecret" placeholder="Enter client secret">
              </div>
              <div class="form-group">
                <label>Private Key (JWT Bearer flow — PEM format)</label>
                <textarea class="form-control mono" rows="5" placeholder="-----BEGIN RSA PRIVATE KEY-----&#10;...&#10;-----END RSA PRIVATE KEY-----"></textarea>
              </div>
              <div class="form-group">
                <label>Token Endpoint</label>
                <input class="form-control mono" value="https://login.salesforce.com/services/oauth2/token" readonly style="opacity:0.6">
              </div>
            </div>

            <!-- Objects tab -->
            <div *ngIf="formTab() === 'objects'">
              <p class="section-title">Salesforce Objects to Sync</p>
              <div class="object-checkboxes">
                <label *ngFor="let obj of availableObjects" class="obj-check">
                  <input type="checkbox" [checked]="form.objects?.includes(obj)"
                    (change)="toggleObject(obj)">
                  <span>{{ obj }}</span>
                </label>
              </div>
              <hr class="divider">
              <p class="section-title">Change Data Capture</p>
              <div class="toggle-row" style="margin-bottom:12px">
                <div>
                  <div style="font-weight:500">Enable CDC (Change Data Capture)</div>
                  <div style="font-size:12px;color:var(--text3);margin-top:2px">Streams real-time change events from Salesforce Platform Events bus</div>
                </div>
                <label class="toggle">
                  <input type="checkbox" [(ngModel)]="form.enableCDC">
                  <span class="track"></span><span class="thumb"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div style="font-weight:500">Enable Bulk API 2.0</div>
                  <div style="font-size:12px;color:var(--text3);margin-top:2px">Used for initial full sync and large batch operations (>50K records)</div>
                </div>
                <label class="toggle">
                  <input type="checkbox" [(ngModel)]="form.enableBulkApi">
                  <span class="track"></span><span class="thumb"></span>
                </label>
              </div>
            </div>
          </div>

          <div class="modal__footer">
            <button class="btn btn--ghost" (click)="closeForm()">Cancel</button>
            <button class="btn btn--ghost btn--sm" (click)="testConnection(form)">⚡ Test Connection</button>
            <button class="btn btn--primary" (click)="saveOrg()">
              {{ editing() ? '✓ Save Changes' : '+ Add Org' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Connection test toast -->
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

    .org-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; }

    .org-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 20px;
      display: flex; flex-direction: column; gap: 14px; transition: border-color 0.2s;
      &:hover { border-color: var(--border2); }
    }
    .org-card__top { display: flex; align-items: flex-start; gap: 12px; }
    .org-icon { font-size: 1.8rem; color: #0070d2; flex-shrink: 0; }
    .org-info { flex: 1; }
    .org-name { font-size: 15px; font-weight: 600; margin-bottom: 2px; }
    .org-url  { font-size: 11px; color: var(--text3); }
    .org-meta { display: flex; flex-direction: column; gap: 7px; }
    .meta-row { display: flex; align-items: center; justify-content: space-between; }
    .meta-label { font-size: 11px; font-family: 'DM Mono', monospace; color: var(--text3); text-transform: uppercase; letter-spacing: 0.08em; }
    .org-objects { }
    .org-toggles { display: flex; flex-direction: column; gap: 8px; }
    .toggle-row { display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: var(--text2); }
    .org-actions { display: flex; gap: 6px; padding-top: 6px; border-top: 1px solid var(--border); }

    .add-card {
      border: 2px dashed var(--border); cursor: pointer; align-items: center; justify-content: center; min-height: 200px;
      color: var(--text3); transition: all 0.2s;
      &:hover { border-color: var(--accent2); color: var(--accent2); background: rgba(79,143,255,0.04); }
    }
    .add-icon { font-size: 2rem; margin-bottom: 8px; }
    .add-label { font-size: 13px; font-weight: 500; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); width: 100%; max-width: 640px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 24px 80px rgba(0,0,0,0.6); }
    .modal__header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); h2 { font-size: 16px; font-weight: 700; } }
    .modal__body { flex: 1; overflow-y: auto; padding: 24px; }
    .modal__footer { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 24px; border-top: 1px solid var(--border); }

    .object-checkboxes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .obj-check { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius); cursor: pointer; font-size: 13px; input { accent-color: var(--accent2); } &:hover { border-color: var(--border2); } }

    .toast { position: fixed; bottom: 24px; right: 24px; z-index: 2000; display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: var(--radius); font-size: 13px; animation: fadeIn 0.3s ease; }
    .toast--success { background: var(--surface); border: 1px solid rgba(0,229,155,0.4); color: var(--accent3); }
    .toast--error   { background: var(--surface); border: 1px solid rgba(255,69,96,0.4);  color: var(--danger); }

    @keyframes fadeIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
  `]
})
export class SalesforceConfigComponent {
  showForm  = signal(false);
  editing   = signal(false);
  formTab   = signal<'connection'|'oauth'|'objects'>('connection');
  testResult = signal<{type:'success'|'error', msg:string}|null>(null);

  availableObjects = ['Event', 'Task', 'EmailMessage', 'Contact', 'Lead', 'Opportunity', 'Account'];

  form: Partial<SalesforceOrg> = {};

  constructor(public ds: DataService) {}

  openForm() {
    this.form = { environment: 'production', apiVersion: '59.0', objects: [], enableCDC: true, enableBulkApi: true };
    this.editing.set(false);
    this.formTab.set('connection');
    this.showForm.set(true);
  }

  editOrg(org: SalesforceOrg) {
    this.form = { ...org };
    this.editing.set(true);
    this.formTab.set('connection');
    this.showForm.set(true);
  }

  closeForm() { this.showForm.set(false); }

  saveOrg() {
    if (!this.form.name || !this.form.instanceUrl) return;
    this.ds.saveSfOrg(this.form as SalesforceOrg);
    this.closeForm();
  }

  deleteOrg(id: string) {
    if (confirm('Remove this Salesforce org?')) this.ds.deleteSfOrg(id);
  }

  toggleObject(obj: string) {
    const list = this.form.objects ?? [];
    this.form.objects = list.includes(obj) ? list.filter(o => o !== obj) : [...list, obj];
  }

  testConnection(org: any) {
    this.testResult.set(null);
    setTimeout(() => {
      const ok = Math.random() > 0.3;
      this.testResult.set(ok
        ? { type: 'success', msg: `✓ Connected to ${org.name || 'org'} — API v${org.apiVersion || '?'} reachable` }
        : { type: 'error',   msg: `✗ Connection failed — check Instance URL and credentials` }
      );
      setTimeout(() => this.testResult.set(null), 5000);
    }, 1200);
  }

  statusClass(s: string) { return { active: 'active', inactive: 'inactive', error: 'error', testing: 'info' }[s] ?? 'inactive'; }
  envColor(e: string) { return { production: 'cyan', sandbox: 'blue', developer: 'purple' }[e] ?? ''; }
}
