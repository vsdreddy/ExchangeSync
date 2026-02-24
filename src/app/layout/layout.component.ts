import { Component, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DataService } from '../core/services/data.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="bg-grid"></div>

    <!-- Sidebar -->
    <aside class="sidebar" [class.collapsed]="collapsed()">
      <div class="sidebar__brand">
        <div class="brand-logo">
          <span class="brand-icon">⟳</span>
          <span class="brand-name" *ngIf="!collapsed()">SyncAdmin</span>
        </div>
        <button class="collapse-btn" (click)="toggleSidebar()">
          {{ collapsed() ? '›' : '‹' }}
        </button>
      </div>

      <nav class="sidebar__nav">
        <div class="nav-section-label" *ngIf="!collapsed()">Overview</div>
        <a class="nav-item" routerLink="/dashboard" routerLinkActive="active">
          <span class="nav-icon">◈</span>
          <span class="nav-label" *ngIf="!collapsed()">Dashboard</span>
        </a>
        <a class="nav-item" routerLink="/monitoring" routerLinkActive="active">
          <span class="nav-icon">◉</span>
          <span class="nav-label" *ngIf="!collapsed()">Monitoring</span>
          <span class="nav-badge" *ngIf="!collapsed() && dlqCount() > 0">{{ dlqCount() }}</span>
        </a>

        <div class="nav-section-label" *ngIf="!collapsed()">Configuration</div>
        <a class="nav-item" routerLink="/salesforce" routerLinkActive="active">
          <span class="nav-icon">☁</span>
          <span class="nav-label" *ngIf="!collapsed()">Salesforce Orgs</span>
          <span class="nav-badge nav-badge--green" *ngIf="!collapsed()">{{ ds.sfOrgs().length }}</span>
        </a>
        <a class="nav-item" routerLink="/exchange" routerLinkActive="active">
          <span class="nav-icon">✉</span>
          <span class="nav-label" *ngIf="!collapsed()">Exchange</span>
          <span class="nav-badge nav-badge--green" *ngIf="!collapsed()">{{ ds.exchangeConfigs().length }}</span>
        </a>
        <a class="nav-item" routerLink="/mappings" routerLinkActive="active">
          <span class="nav-icon">⇌</span>
          <span class="nav-label" *ngIf="!collapsed()">Mapping Rules</span>
        </a>

        <div class="nav-section-label" *ngIf="!collapsed()">System</div>
        <a class="nav-item" routerLink="/settings" routerLinkActive="active">
          <span class="nav-icon">⚙</span>
          <span class="nav-label" *ngIf="!collapsed()">Settings</span>
        </a>
      </nav>

      <div class="sidebar__footer" *ngIf="!collapsed()">
        <div class="sys-status">
          <span class="live-dot"></span>
          <span>All systems operational</span>
        </div>
        <div class="ver-info mono">v2.4.1</div>
      </div>
    </aside>

    <!-- Main area -->
    <div class="main-wrap" [class.expanded]="collapsed()">
      <!-- Header -->
      <header class="top-header">
        <div class="header-left">
          <div class="breadcrumb mono">{{ currentPage() }}</div>
        </div>
        <div class="header-right">
          <div class="header-stat">
            <span class="stat-dot dot-green"></span>
            <span class="mono" style="font-size:11px">24,831 msg/hr</span>
          </div>
          <div class="header-stat warn">
            <span class="stat-dot dot-warn"></span>
            <span class="mono" style="font-size:11px">DLQ: 3</span>
          </div>
          <button class="btn btn--ghost btn--sm">Docs</button>
          <div class="avatar">AD</div>
        </div>
      </header>

      <!-- Page content -->
      <main class="page-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    :host { display: flex; height: 100vh; overflow: hidden; position: relative; z-index: 1; }

    .sidebar {
      width: var(--sidebar-w);
      min-width: var(--sidebar-w);
      background: var(--surface);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      transition: width 0.25s, min-width 0.25s;
      z-index: 100;
      &.collapsed { width: 56px; min-width: 56px; }
    }

    .sidebar__brand {
      height: var(--header-h);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 12px;
      border-bottom: 1px solid var(--border);
      flex-shrink: 0;
    }
    .brand-logo { display: flex; align-items: center; gap: 10px; overflow: hidden; }
    .brand-icon { font-size: 1.5rem; color: var(--accent); flex-shrink: 0; }
    .brand-name { font-size: 15px; font-weight: 700; white-space: nowrap; }
    .collapse-btn { background: none; border: 1px solid var(--border); color: var(--text3); border-radius: 6px; width: 24px; height: 24px; cursor: pointer; font-size: 14px; flex-shrink: 0; transition: all 0.18s; &:hover { color: var(--text); border-color: var(--accent2); } }

    .sidebar__nav { flex: 1; padding: 12px 8px; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
    .nav-section-label { font-size: 10px; font-family: 'DM Mono', monospace; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text3); padding: 12px 8px 5px; }
    .nav-item {
      display: flex; align-items: center; gap: 10px; padding: 9px 8px; border-radius: 8px;
      color: var(--text3); text-decoration: none; transition: all 0.18s; font-size: 13px; font-weight: 500;
      &:hover { color: var(--text); background: var(--surface2); }
      &.active { color: var(--accent); background: rgba(0,200,255,0.08); border: 1px solid rgba(0,200,255,0.15); }
    }
    .nav-icon { font-size: 1rem; flex-shrink: 0; width: 20px; text-align: center; }
    .nav-label { flex: 1; white-space: nowrap; }
    .nav-badge { background: rgba(255,69,96,0.15); border: 1px solid rgba(255,69,96,0.3); color: var(--danger); font-size: 10px; font-family: 'DM Mono', monospace; padding: 1px 6px; border-radius: 10px; &--green { background: rgba(0,229,155,0.12); border-color: rgba(0,229,155,0.3); color: var(--accent3); } }

    .sidebar__footer { padding: 12px 12px; border-top: 1px solid var(--border); }
    .sys-status { display: flex; align-items: center; gap: 7px; font-size: 11px; color: var(--text3); margin-bottom: 4px; }
    .live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent3); animation: pulse 2s infinite; flex-shrink: 0; }
    .ver-info { font-size: 10px; color: var(--text3); }

    .main-wrap { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .top-header { height: var(--header-h); background: var(--surface); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 24px; flex-shrink: 0; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .breadcrumb { font-size: 12px; color: var(--text3); text-transform: uppercase; letter-spacing: 0.1em; }
    .header-right { display: flex; align-items: center; gap: 12px; }
    .header-stat { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 6px; background: var(--surface2); border: 1px solid var(--border); &.warn { border-color: rgba(255,69,96,0.3); } }
    .stat-dot { width: 6px; height: 6px; border-radius: 50%; &.dot-green { background: var(--accent3); animation: pulse 2s infinite; } &.dot-warn { background: var(--danger); } }
    .avatar { width: 32px; height: 32px; background: linear-gradient(135deg, var(--accent2), var(--accent5)); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; cursor: pointer; }

    .page-content { flex: 1; overflow-y: auto; padding: 28px 24px; }

    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
  `]
})
export class LayoutComponent {
  collapsed = signal(false);

  constructor(public ds: DataService) {}

  toggleSidebar() { this.collapsed.update(v => !v); }

  dlqCount() {
    return this.ds.queueMetrics().find(q => q.objectType === 'dlq')?.depth ?? 0;
  }

  currentPage() {
    return window.location.pathname.replace('/', '') || 'dashboard';
  }
}
