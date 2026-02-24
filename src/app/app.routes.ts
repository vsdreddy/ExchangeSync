import { Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',  loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'salesforce', loadComponent: () => import('./pages/salesforce-config/salesforce-config.component').then(m => m.SalesforceConfigComponent) },
      { path: 'exchange',   loadComponent: () => import('./pages/exchange-config/exchange-config.component').then(m => m.ExchangeConfigComponent) },
      { path: 'mappings',   loadComponent: () => import('./pages/mapping-rules/mapping-rules.component').then(m => m.MappingRulesComponent) },
      { path: 'monitoring', loadComponent: () => import('./pages/monitoring/monitoring.component').then(m => m.MonitoringComponent) },
      { path: 'settings',   loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent) },
    ]
  }
];
