import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { CampaignInput, CampaignSummary } from '../../core/models';
import { formatDate } from '../../core/utils';

@Component({
  selector: 'app-campaigns',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <p class="eyebrow">MULTI-AGENT STUDIO</p>
        <h1>Campaigns</h1>
        <p class="muted">
          Research, choose, plan, create and monitor.
          Each step is run by a dedicated AI agent.
        </p>
      </div>

      <button class="btn btn-primary" (click)="showForm = !showForm">
        {{ showForm ? 'Close' : '+ New campaign' }}
      </button>
    </div>

    <section class="panel form-panel" *ngIf="showForm">
      <form (ngSubmit)="create()">

        <label>Campaign name</label>
        <input
          [(ngModel)]="form.name"
          name="name"
          placeholder="Example: Calicut property investors - December"
          required>

        <label>Niche / topic</label>
        <input
          [(ngModel)]="form.niche"
          name="niche"
          placeholder="Example: Real estate investment in Calicut"
          required>

        <label>Goal</label>
        <input
          [(ngModel)]="form.goal"
          name="goal"
          placeholder="Example: Generate 30 qualified enquiries in a month"
          required>

        <label>Target audience (optional)</label>
        <input
          [(ngModel)]="form.audience"
          name="audience"
          placeholder="Example: NRIs and first-time investors in Kerala">

        <label>Brand notes (optional)</label>
        <textarea
          [(ngModel)]="form.brand_notes"
          name="brand_notes"
          rows="3"
          placeholder="Tone, do's and don'ts, services, offers...">
        </textarea>

        <label>Script language</label>
        <input
          [(ngModel)]="form.language"
          name="language"
          placeholder="English, Manglish, Malayalam...">

        <p class="error-message" *ngIf="error">{{ error }}</p>

        <button
          class="btn btn-primary"
          [disabled]="creating || !form.name.trim() || !form.niche.trim() || !form.goal.trim()">
          {{ creating ? 'Creating...' : 'Create campaign' }}
        </button>

      </form>
    </section>

    <div class="empty-state panel" *ngIf="!loading && campaigns.length === 0 && !showForm">
      <h3>No campaigns yet</h3>
      <p>Create your first campaign and let the agents do the heavy lifting.</p>
    </div>

    <div class="history-list" [style.margin-top.px]="showForm ? 20 : 0">
      <article class="panel history-card" *ngFor="let c of campaigns">

        <div class="history-info">
          <span class="history-type">{{ stageLabel(c.stage) }}</span>
          <h3>{{ c.name }}</h3>
          <small>
            {{ c.niche }} · {{ c.posts }} posts ·
            {{ formatDate(c.created_at) }}
          </small>
        </div>

        <div class="button-row">
          <a class="btn btn-primary" [routerLink]="['/campaigns', c.id]">Open</a>
          <button class="btn btn-danger-outline" (click)="remove(c)">Delete</button>
        </div>

      </article>
    </div>
  `
})
export class CampaignsComponent implements OnInit {
  campaigns: CampaignSummary[] = [];

  loading = true;
  creating = false;
  showForm = false;
  error = '';

  form: CampaignInput = {
    name: '',
    niche: '',
    goal: '',
    audience: '',
    brand_notes: '',
    language: 'English'
  };

  formatDate = formatDate;

  constructor(
    private api: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.listCampaigns().subscribe({
      next: data => {
        this.campaigns = data;
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  stageLabel(stage: string): string {
    const labels: Record<string, string> = {
      research: 'Next: Research',
      choose: 'Next: Choose idea',
      plan: 'Next: Plan',
      create: 'Next: Create',
      monitor: 'Ready to monitor'
    };

    return labels[stage] || stage;
  }

  create(): void {
    this.creating = true;
    this.error = '';

    this.api.createCampaign(this.form).subscribe({
      next: campaign => {
        this.creating = false;
        this.router.navigate(['/campaigns', campaign.id]);
      },
      error: err => {
        this.creating = false;
        this.error =
          typeof err.error?.detail === 'string'
            ? err.error.detail
            : 'Please check the fields and try again.';
      }
    });
  }

  remove(campaign: CampaignSummary): void {
    if (!confirm(`Delete "${campaign.name}"?`)) return;

    this.api.deleteCampaign(campaign.id).subscribe({
      next: () => {
        this.campaigns = this.campaigns.filter(c => c.id !== campaign.id);
      },
      error: () => alert('Could not delete this campaign.')
    });
  }
}