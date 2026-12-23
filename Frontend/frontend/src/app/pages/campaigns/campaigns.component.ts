import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../../core/api.service';
import { CampaignInput, CampaignSummary } from '../../core/models';
import { formatDate } from '../../core/utils';

const OTHER = '__other';

@Component({
  selector: 'app-campaigns',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <p class="eyebrow">Content plans</p>
        <h1>What are we creating?</h1>
        <p class="muted">
          Answer two quick questions and we’ll plan and write your posts.
        </p>
      </div>

      <button
        class="btn btn-primary"
        *ngIf="campaigns.length"
        (click)="showForm = !showForm">
        {{ showForm ? 'Close' : '+ New plan' }}
      </button>
    </div>

    <!-- ============ CREATE FORM ============ -->
    <section class="panel form-panel" *ngIf="showForm">
      <form (ngSubmit)="create()">

        <label>What do you post about?</label>
        <input
          [(ngModel)]="niche"
          name="niche"
          maxlength="200"
          placeholder="e.g. Real estate investing in Calicut"
          autocomplete="off">

        <label>What’s your goal?</label>
        <div class="chip-row">
          <button
            type="button"
            class="chip"
            *ngFor="let g of goalOptions"
            [class.on]="goalChoice === g"
            (click)="goalChoice = g">
            {{ g }}
          </button>

          <button
            type="button"
            class="chip"
            [class.on]="goalChoice === other"
            (click)="goalChoice = other">
            Something else
          </button>
        </div>

        <input
          *ngIf="goalChoice === other"
          [(ngModel)]="customGoal"
          name="customGoal"
          maxlength="300"
          placeholder="Describe your goal">

        <label>Which language should we write in?</label>
        <div class="chip-row">
          <button
            type="button"
            class="chip"
            *ngFor="let l of languageOptions"
            [class.on]="languageChoice === l"
            (click)="languageChoice = l">
            {{ l }}
          </button>

          <button
            type="button"
            class="chip"
            [class.on]="languageChoice === other"
            (click)="languageChoice = other">
            Other
          </button>
        </div>

        <input
          *ngIf="languageChoice === other"
          [(ngModel)]="customLanguage"
          name="customLanguage"
          maxlength="40"
          placeholder="e.g. Tamil, Arabic">

        <details class="more">
          <summary>More options</summary>

          <label>Who is your audience? <small>(optional)</small></label>
          <input
            [(ngModel)]="audience"
            name="audience"
            maxlength="300"
            placeholder="e.g. NRIs and first-time investors in Kerala">

          <label>Anything we should know about your brand? <small>(optional)</small></label>
          <textarea
            [(ngModel)]="brandNotes"
            name="brandNotes"
            rows="3"
            maxlength="1000"
            placeholder="Tone of voice, services, offers, things to avoid...">
          </textarea>

          <label>Plan name <small>(optional)</small></label>
          <input
            [(ngModel)]="name"
            name="name"
            maxlength="80"
            placeholder="We’ll name it for you">
        </details>

        <p class="error-message" *ngIf="error">{{ error }}</p>

        <div class="button-row">
          <button
            class="btn btn-primary btn-lg"
            [disabled]="creating || !canCreate">
            {{ creating ? 'Creating...' : 'Continue →' }}
          </button>
        </div>

      </form>
    </section>

    <!-- ============ LIST ============ -->
    <div
      class="history-list"
      *ngIf="campaigns.length"
      [style.margin-top.px]="showForm ? 28 : 0">

      <article class="panel history-card" *ngFor="let c of campaigns">

        <div class="history-info">
          <span class="history-type">{{ stageLabel(c.stage) }}</span>
          <h3>{{ c.name }}</h3>
          <small>
            {{ c.posts ? c.posts + ' posts · ' : '' }}{{ formatDate(c.created_at) }}
          </small>
        </div>

        <div class="button-row">
          <a class="btn btn-primary" [routerLink]="['/campaigns', c.id]">Open</a>
          <button class="btn btn-ghost" (click)="remove(c)">Delete</button>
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

  other = OTHER;

  goalOptions = [
    'Get more followers',
    'Get more enquiries',
    'Build my brand',
    'Sell a product or service'
  ];

  languageOptions = ['English', 'Manglish', 'Malayalam', 'Hindi'];

  niche = '';
  goalChoice = this.goalOptions[0];
  customGoal = '';
  languageChoice = 'English';
  customLanguage = '';
  audience = '';
  brandNotes = '';
  name = '';

  formatDate = formatDate;

  constructor(
    private api: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  get goal(): string {
    return this.goalChoice === OTHER
      ? this.customGoal.trim()
      : this.goalChoice;
  }

  get language(): string {
    return this.languageChoice === OTHER
      ? this.customLanguage.trim()
      : this.languageChoice;
  }

  get canCreate(): boolean {
    return (
      this.niche.trim().length >= 2 &&
      this.goal.length >= 2 &&
      this.language.length >= 2
    );
  }

  load(): void {
    this.api.listCampaigns().subscribe({
      next: data => {
        this.campaigns = data;
        this.loading = false;

        // First-time users go straight to the form.
        if (data.length === 0) {
          this.showForm = true;
        }
      },
      error: () => this.loading = false
    });
  }

  stageLabel(stage: string): string {
    const labels: Record<string, string> = {
      research: 'Not started',
      choose: 'Choose an idea',
      plan: 'Plan your calendar',
      create: 'Write your posts',
      monitor: 'Posts ready'
    };

    return labels[stage] || stage;
  }

  create(): void {
    if (!this.canCreate) return;

    const niche = this.niche.trim();

    const payload: CampaignInput = {
      name: (this.name.trim() || niche).slice(0, 80),
      niche,
      goal: this.goal,
      audience: this.audience.trim(),
      brand_notes: this.brandNotes.trim(),
      language: this.language
    };

    this.creating = true;
    this.error = '';

    this.api.createCampaign(payload).subscribe({
      next: campaign => {
        this.creating = false;
        this.router.navigate(['/campaigns', campaign.id]);
      },
      error: err => {
        this.creating = false;
        this.error =
          typeof err.error?.detail === 'string'
            ? err.error.detail
            : 'Please check your answers and try again.';
      }
    });
  }

  remove(campaign: CampaignSummary): void {
    if (!confirm(`Delete "${campaign.name}"?`)) return;

    this.api.deleteCampaign(campaign.id).subscribe({
      next: () => {
        this.campaigns = this.campaigns.filter(c => c.id !== campaign.id);
      },
      error: () => alert('Could not delete this plan.')
    });
  }
}