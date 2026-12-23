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
          <a
            routerLink="/"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{exact: true}"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>
            Home
          </a>

          <p class="nav-label">CREATE</p>

          <a
            routerLink="/campaigns"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.7 1.8L21.5 17.5l-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/></svg>
            Content Plans
          </a>

          <a
            routerLink="/ideas"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>
            Quick Ideas
          </a>

          <p class="nav-label">YOUR REELS</p>

          <a
            routerLink="/upload"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>
            Upload a Reel
          </a>

          <a
            routerLink="/metrics"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><path d="M4 20V11M10 20V5M16 20v-8M21 20H3"/></svg>
            Add your numbers
          </a>

          <a
            routerLink="/analysis"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
            Get feedback
          </a>

          <a
            routerLink="/history"
            routerLinkActive="active"
            (click)="closeMobileMenu()">
            <svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            History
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
              <svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>

            <span class="topbar-title">GrowthLens</span>
          </div>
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
