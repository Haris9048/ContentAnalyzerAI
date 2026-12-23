import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Summary, Video } from '../../core/models';
import { ChartComponent } from '../../shared/chart.component';
import { formatNumber, formatDate } from '../../core/utils';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, ChartComponent],
  template: `
    <div class="page-header">
      <div>
        <p class="eyebrow">Welcome back</p>
        <h1>{{ greeting }}<span *ngIf="firstName">, {{ firstName }}</span></h1>
        <p class="muted">Here’s how your content is doing.</p>
      </div>
    </div>

    <section class="hero compact">
      <p class="hero-eyebrow">NEXT UP</p>
      <h2 class="hero-title">Plan your next batch of Reels</h2>
      <p class="hero-sub">
        Tell us what you post about. We’ll find the ideas and write the
        scripts and captions for you.
      </p>
      <a routerLink="/campaigns" class="btn btn-light btn-lg">
        Create a content plan →
      </a>
    </section>

    <div class="stats-grid" *ngIf="summary">

      <div class="stat-card">
        <span class="stat-label">Reels tracked</span>
        <strong>{{ formatNumber(summary.videos) }}</strong>
      </div>

      <div class="stat-card">
        <span class="stat-label">Total views</span>
        <strong>{{ formatNumber(summary.views) }}</strong>
      </div>

      <div class="stat-card">
        <span class="stat-label">Engagement</span>
        <strong>{{ summary.engagement_rate }}%</strong>
        <small>Likes, comments, shares and saves</small>
      </div>

      <div class="stat-card">
        <span class="stat-label">New followers</span>
        <strong>{{ formatNumber(summary.followers_gained) }}</strong>
      </div>

    </div>

    <div class="content-grid" *ngIf="videos.length">
      <section class="panel chart-panel">
        <div class="section-heading">
          <div>
            <h2>Views per Reel</h2>
            <p class="muted">Your latest uploads</p>
          </div>
        </div>

        <app-chart
          [labels]="chartLabels"
          [values]="chartValues"
          label="Views"
          type="bar">
        </app-chart>
      </section>

      <section class="panel">
        <div class="section-heading">
          <div>
            <h2>Recent Reels</h2>
          </div>

          <a routerLink="/metrics" class="text-link">Add numbers</a>
        </div>

        <div class="recent-list">
          <div class="recent-item" *ngFor="let video of videos.slice(0, 5)">
            <div class="video-icon">▶</div>

            <div class="recent-info">
              <strong>{{ video.title }}</strong>
              <small>{{ formatDate(video.created_at) }}</small>
            </div>

            <div class="recent-views">
              {{ formatNumber(video.metrics.views) }} views
            </div>
          </div>
        </div>
      </section>
    </div>

    <div class="empty-state panel" *ngIf="!videos.length">
      <h3>No Reels yet</h3>
      <p>Upload a Reel and add its numbers to see how it performs.</p>
      <a routerLink="/upload" class="btn btn-secondary">Upload your first Reel</a>
    </div>

    <div class="quick-actions">
      <a routerLink="/analysis" class="quick-action">
        <span>
          <svg class="ico" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
        </span>
        <div>
          <strong>Get feedback on a Reel</strong>
          <small>See what worked and what to improve.</small>
        </div>
      </a>

      <a routerLink="/ideas" class="quick-action">
        <span>
          <svg class="ico" viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>
        </span>
        <div>
          <strong>Quick content ideas</strong>
          <small>Get 10 Reel ideas for any topic.</small>
        </div>
      </a>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  summary: Summary | null = null;
  videos: Video[] = [];

  chartLabels: string[] = [];
  chartValues: number[] = [];

  formatNumber = formatNumber;
  formatDate = formatDate;

  constructor(
    private api: ApiService,
    private auth: AuthService
  ) {}

  get firstName(): string {
    const name = this.auth.currentUser()?.name || '';
    return name.split(' ')[0];
  }

  get greeting(): string {
    const hour = new Date().getHours();

    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.api.summary().subscribe({
      next: data => this.summary = data
    });

    this.api.listVideos().subscribe({
      next: data => {
        this.videos = data;

        const recent = [...data].reverse().slice(-7);

        this.chartLabels = recent.map(v => v.title);
        this.chartValues = recent.map(v => v.metrics.views);
      }
    });
  }
}