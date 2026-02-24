import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../core/services/data.service';
import { MappingRule } from '../../core/models';

@Component({
  selector: 'app-mapping-rules',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">Field Mapping Rules</h1>
          <p class="page-subtitle mono">Configure field mappings between Salesforce and Exchange</p>
        </div>
        <button class="btn btn--primary" (click)="openForm()">+ Add Rule</button>
      </div>

      <!-- Object type filter -->
      <div class="tab-bar">
        <button class="tab" [class.active]="filterType() === 'all'"     (click)="filterType.set('all')">All ({{ ds.mappingRules().length }})</button>
        <button class="tab" [class.active]="filterType() === 'calendar'"(click)="filterType.set('calendar')">📅 Calendar ({{ countByType('calendar') }})</button>
        <button class="tab" [class.active]="filterType() === 'email'"   (click)="filterType.set('email')">✉ Email ({{ countByType('email') }})</button>
        <button class="tab" [class.active]="filterType() === 'task'"    (click)="filterType.set('task')">✅ Tasks ({{ countByType('task') }})</button>
        <button class="tab" [class.active]="filterType() === 'contact'" (click)="filterType.set('contact')">👤 Contacts ({{ countByType('contact') }})</button>
      </div>

      <!-- Mapper visual header -->
      <div class="mapper-header">
        <div class="mapper-side">
          <div class="mapper-logo sf">☁</div>
          <div>
            <div style="font-weight:600;font-size:14px">Salesforce</div>
            <div class="mono" style="font-size:11px;color:var(--text3)">Source / Target Fields</div>
          </div>
        </div>
        <div class="mapper-center">⇌ Field Mapper</div>
        <div class="mapper-side right">
          <div>
            <div style="font-weight:600;font-size:14px;text-align:right">Exchange</div>
            <div class="mono" style="font-size:11px;color:var(--text3);text-align:right">Source / Target Fields</div>
          </div>
          <div class="mapper-logo ex">✉</div>
        </div>
      </div>

      <!-- Rules table -->
      <div class="card" style="padding:0">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:40px">On</th>
              <th>Rule Name</th>
              <th>Object</th>
              <th>SF Field</th>
              <th>Direction</th>
              <th>Exchange Field</th>
              <th>Transform</th>
              <th>Conflict</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let rule of filteredRules()" [class.dimmed]="!rule.isActive">
              <td>
                <label class="toggle" style="width:36px;height:20px">
                  <input type="checkbox" [checked]="rule.isActive" (change)="ds.toggleMappingRule(rule.id)">
                  <span class="track"></span><span class="thumb" style="top:2px;left:2px;width:14px;height:14px"></span>
                </label>
              </td>
              <td>
                <span style="font-weight:500">{{ rule.name }}</span>
                <span *ngIf="rule.isRequired" style="color:var(--danger);margin-left:4px;font-size:11px">*</span>
              </td>
              <td>
                <span [class]="'chip chip--' + getObjColor(rule.objectType)">{{ rule.objectType }}</span>
              </td>
              <td class="mono" style="font-size:12px;color:var(--accent2)">{{ rule.sfField }}</td>
              <td>
                <span class="dir-badge dir--{{ rule.direction }}">{{ dirLabel(rule.direction) }}</span>
              </td>
              <td class="mono" style="font-size:12px;color:var(--accent3)">{{ rule.exchangeField }}</td>
              <td>
                <span *ngIf="rule.transform" class="chip chip--purple">{{ rule.transform }}</span>
                <span *ngIf="!rule.transform" style="color:var(--text3);font-size:11px">—</span>
              </td>
              <td>
                <span [class]="'chip chip--' + conflictColor(rule.conflictStrategy)" style="font-size:10px">{{ conflictLabel(rule.conflictStrategy) }}</span>
              </td>
              <td>
                <div style="display:flex;gap:4px">
                  <button class="btn btn--ghost btn--icon btn--sm" (click)="editRule(rule)" title="Edit">✎</button>
                  <button class="btn btn--danger btn--icon btn--sm" (click)="ds.deleteMappingRule(rule.id)" title="Delete">✕</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modal -->
      <div class="modal-overlay" *ngIf="showForm()" (click)="closeForm()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal__header">
            <h2>{{ editing() ? 'Edit' : 'Add' }} Mapping Rule</h2>
            <button class="btn btn--ghost btn--icon" (click)="closeForm()">✕</button>
          </div>
          <div class="modal__body">
            <div class="grid-2">
              <div class="form-group">
                <label>Rule Name *</label>
                <input class="form-control" [(ngModel)]="form.name" placeholder="e.g. Event Subject">
              </div>
              <div class="form-group">
                <label>Object Type *</label>
                <select class="form-control" [(ngModel)]="form.objectType">
                  <option value="calendar">Calendar</option>
                  <option value="email">Email</option>
                  <option value="task">Task</option>
                  <option value="contact">Contact</option>
                </select>
              </div>
            </div>

            <!-- Visual mapper -->
            <div class="visual-mapper">
              <div class="vm-side">
                <div class="vm-label">Salesforce Field</div>
                <input class="form-control mono" [(ngModel)]="form.sfField" placeholder="e.g. Subject">
                <div style="font-size:11px;color:var(--text3);margin-top:4px">API name of the SF field (dot notation for related: Account.Name)</div>
              </div>
              <div class="vm-arrow">
                <select class="dir-select" [(ngModel)]="form.direction">
                  <option value="sf_to_exchange">→ SF → EX</option>
                  <option value="exchange_to_sf">← EX → SF</option>
                  <option value="bidirectional">⇌ Both</option>
                </select>
              </div>
              <div class="vm-side">
                <div class="vm-label">Exchange Field</div>
                <input class="form-control mono" [(ngModel)]="form.exchangeField" placeholder="e.g. Subject">
                <div style="font-size:11px;color:var(--text3);margin-top:4px">Graph API / EWS property path</div>
              </div>
            </div>

            <div class="grid-2" style="margin-top:16px">
              <div class="form-group">
                <label>Transform Function</label>
                <select class="form-control" [(ngModel)]="form.transform">
                  <option value="">None</option>
                  <option value="html_to_mime">html_to_mime</option>
                  <option value="task_status_map">task_status_map</option>
                  <option value="rrule_normalize">rrule_normalize</option>
                  <option value="timestamp_utc">timestamp_utc</option>
                  <option value="phone_e164">phone_e164</option>
                  <option value="custom_js">custom_js</option>
                </select>
              </div>
              <div class="form-group">
                <label>Conflict Resolution</label>
                <select class="form-control" [(ngModel)]="form.conflictStrategy">
                  <option value="last_write_wins">Last Write Wins</option>
                  <option value="sf_wins">Salesforce Wins</option>
                  <option value="exchange_wins">Exchange Wins</option>
                  <option value="manual">Manual Review</option>
                </select>
              </div>
            </div>

            <div *ngIf="form.transform === 'custom_js'" class="form-group">
              <label>Custom Transform JS</label>
              <textarea class="form-control mono" [(ngModel)]="form.defaultValue" rows="5"
                placeholder="// value = incoming field value&#10;// return transformed value&#10;return value.trim().toLowerCase();"></textarea>
            </div>

            <div style="display:flex;gap:20px;margin-top:8px">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px">
                <input type="checkbox" [(ngModel)]="form.isRequired" style="accent-color:var(--accent2)"> Required field
              </label>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px">
                <input type="checkbox" [(ngModel)]="form.isActive" style="accent-color:var(--accent2)"> Active
              </label>
            </div>
          </div>
          <div class="modal__footer">
            <button class="btn btn--ghost" (click)="closeForm()">Cancel</button>
            <button class="btn btn--primary" (click)="saveRule()">{{ editing() ? '✓ Save' : '+ Add Rule' }}</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
    .page-title { font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; }
    .page-subtitle { font-size: 11px; color: var(--text3); margin-top: 2px; }

    .mapper-header { display: flex; align-items: center; justify-content: space-between; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 16px 20px; margin-bottom: 16px; }
    .mapper-side { display: flex; align-items: center; gap: 12px; &.right { flex-direction: row-reverse; } }
    .mapper-logo { font-size: 1.5rem; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 8px; &.sf { background: rgba(0,112,210,0.15); color: #0070d2; } &.ex { background: rgba(0,120,212,0.15); color: #0078d4; } }
    .mapper-center { font-size: 13px; font-weight: 600; color: var(--accent); background: rgba(0,200,255,0.08); border: 1px solid rgba(0,200,255,0.2); padding: 6px 16px; border-radius: 20px; }

    .dir-badge { font-size: 11px; font-family: 'DM Mono', monospace; padding: 2px 8px; border-radius: 4px; }
    .dir--sf_to_exchange   { background: rgba(0,200,255,0.1);  color: var(--accent);  }
    .dir--exchange_to_sf   { background: rgba(0,229,155,0.1);  color: var(--accent3); }
    .dir--bidirectional    { background: rgba(162,89,255,0.1); color: var(--accent5); }

    .dimmed td { opacity: 0.4; }

    .visual-mapper { display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: center; background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; }
    .vm-side { }
    .vm-label { font-size: 11px; font-family: 'DM Mono', monospace; color: var(--text3); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px; }
    .vm-arrow { display: flex; align-items: center; flex-direction: column; gap: 4px; }
    .dir-select { background: var(--surface); border: 1px solid var(--accent2); border-radius: 6px; color: var(--accent2); font-family: 'DM Mono', monospace; font-size: 11px; padding: 4px 8px; cursor: pointer; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); width: 100%; max-width: 680px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 24px 80px rgba(0,0,0,0.6); }
    .modal__header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); h2 { font-size: 16px; font-weight: 700; } }
    .modal__body { flex: 1; overflow-y: auto; padding: 24px; }
    .modal__footer { display: flex; gap: 8px; justify-content: flex-end; padding: 16px 24px; border-top: 1px solid var(--border); }
  `]
})
export class MappingRulesComponent {
  filterType = signal<string>('all');
  showForm   = signal(false);
  editing    = signal(false);
  form: Partial<MappingRule> = {};

  constructor(public ds: DataService) {}

  filteredRules = computed(() => {
    const type = this.filterType();
    return type === 'all' ? this.ds.mappingRules() : this.ds.mappingRules().filter(r => r.objectType === type);
  });

  countByType(type: string) {
    return this.ds.mappingRules().filter(r => r.objectType === type).length;
  }

  openForm() {
    this.form = { objectType: 'calendar', direction: 'bidirectional', conflictStrategy: 'last_write_wins', isRequired: false, isActive: true };
    this.editing.set(false);
    this.showForm.set(true);
  }

  editRule(rule: MappingRule) {
    this.form = { ...rule };
    this.editing.set(true);
    this.showForm.set(true);
  }

  closeForm() { this.showForm.set(false); }

  saveRule() {
    if (!this.form.name || !this.form.sfField || !this.form.exchangeField) return;
    this.ds.saveMappingRule(this.form as MappingRule);
    this.closeForm();
  }

  getObjColor(t: string) { return { calendar:'cyan', email:'blue', task:'green', contact:'purple' }[t] ?? ''; }
  dirLabel(d: string) { return { sf_to_exchange: 'SF → EX', exchange_to_sf: 'EX → SF', bidirectional: '⇌ Both' }[d] ?? d; }
  conflictLabel(c: string) { return { sf_wins: 'SF Wins', exchange_wins: 'EX Wins', last_write_wins: 'Last Write', manual: 'Manual' }[c] ?? c; }
  conflictColor(c: string) { return { sf_wins: 'cyan', exchange_wins: 'green', last_write_wins: 'blue', manual: 'purple' }[c] ?? ''; }
}
