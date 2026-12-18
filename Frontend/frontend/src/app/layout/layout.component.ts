import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet
  ],
  template: `
    <div class="app-shell">

      <!-- Mobile sidebar backdrop -->
      <button
        *ngIf="isMobileMenuOpen"
        class="sidebar-backdrop"
        aria-label="Close navigation menu"
        (click)="closeMobileMenu()">
      </button>

      <!-- Sidebar -->
      <aside
        class="sidebar"
        [class.mobile-open]="isMobileMenuOpen">

        <div class="brand">
          <div class="brand-icon">G</div>
          <span>GrowthLens</span>
        </div>

        <nav>
          <p class="nav-label">WORKSPACE</p>

          <a
            routerLink="/"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{exact: true}"
            (click)="closeMobileMenu()">
            <span>▦</span> Dashboard
          </a>

          <a
            routerLink="/campaigns"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <span>⚡</span> Campaigns
          </a>

          <a
            routerLink="/upload"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <span>↑</span> Upload Reel
          </a>

          <a
            routerLink="/metrics"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <span>◷</span> Metrics
          </a>

          <a
            routerLink="/analysis"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <span>✧</span> AI Analysis
          </a>

          <a
            routerLink="/ideas"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <span>✳</span> Content Ideas
          </a>

          <a
            routerLink="/history"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <span>↻</span> History
          </a>
        </nav>

        <div class="sidebar-bottom">
          <div class="user-info">
            <div class="avatar">
              {{ auth.currentUser()?.name?.charAt(0) || 'U' }}
            </div>

            <div class="user-text">
              <strong>{{ auth.currentUser()?.name }}</strong>
              <small>{{ auth.currentUser()?.email }}</small>
            </div>
          </div>

          <button
            class="logout-btn"
            (click)="closeMobileMenu(); auth.logout()">
            Log out
          </button>
        </div>
      </aside>

      <!-- Main content -->
      <main class="main-area">

        <header class="topbar">
          <div class="topbar-left">

            <button
              class="mobile-menu-btn"
              aria-label="Open navigation menu"
              [attr.aria-expanded]="isMobileMenuOpen"
              (click)="toggleMobileMenu()">
              ☰
            </button>

            <span class="topbar-title">
              Multi-Agent Content Studio
            </span>
          </div>

          <span class="status-pill">● Workspace</span>
        </header>

        <div class="page-content">
          <router-outlet />
        </div>

      </main>

    </div>
  `
})
export class LayoutComponent {

  isMobileMenuOpen = false;

  constructor(public auth: AuthService) {}

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }
}