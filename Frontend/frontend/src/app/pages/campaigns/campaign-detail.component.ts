import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ApiService } from '../../core/api.service';
import {
  AgentLogEntry,
  Campaign,
  Idea,
  Metrics,
  Post,
  Stage
} from '../../core/models';
import { formatDate } from '../../core/utils';

@Component({
  selector: 'app-campaign-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <ng-container *ngIf="campaign as c; else loadingTpl">

      <div class="page-header">
        <div>
          <a routerLink="/campaigns" class="text-link">← All content plans</a>
          <h1>{{ c.name }}</h1>
          <p class="muted">{{ c.niche }} · {{ c.goal }}</p>
        </div>
      </div>

      <p class="banner banner-error" *ngIf="error">{{ error }}</p>

      <p class="banner banner-info" *ngIf="workingText">
        <span class="spinner"></span>{{ workingText }}
      </p>

      <!-- ============ BUILDING PROGRESS ============ -->
      <section class="panel progress-card" *ngIf="isBuilding">
        <div class="bar"></div>
        <h2 class="section-title">Creating your content…</h2>
        <p class="muted">
          This usually takes a minute or two. You can leave this page and come
          back, it keeps working.
        </p>

        <ul class="steps">
          <li
            class="step-row"
            *ngFor="let s of buildSteps(c)"
            [class.done]="s.done"
            [class.active]="s.active">
            <span class="step-dot">
              <ng-container *ngIf="s.done">✓</ng-container>
              <span class="spinner" *ngIf="s.active"></span>
            </span>
            <span>{{ s.label }}</span>
          </li>
        </ul>
      </section>

      <!-- ============ START HERE ============ -->
      <section class="hero" *ngIf="!isBuilding && stageIndex(c.stage) < 3">
        <p class="hero-eyebrow">YOUR CONTENT PLAN</p>

        <h2 class="hero-title">
          {{ c.research ? 'Let’s finish your content plan' : 'Let’s build your content plan' }}
        </h2>

        <p class="hero-sub">
          We’ll study your audience, find ideas that fit, plan your calendar
          and write ready-to-post scripts and captions.
        </p>

        <p class="hero-label">How many posts?</p>
        <div class="seg">
          <button
            type="button"
            class="seg-btn"
            *ngFor="let n of countOptions"
            [class.on]="postsCount === n"
            (click)="postsCount = n">
            {{ n }}
          </button>
        </div>

        <div class="hero-actions">
          <button
            class="btn btn-light btn-lg"
            (click)="autopilot()"
            [disabled]="!!busy">
            Create my content →
          </button>
        </div>

        <p class="hero-hint" *ngIf="c.ideas.length">
          Want to choose the idea yourself? Open the Ideas tab below.
        </p>
      </section>

      <!-- ============ TABS ============ -->
      <nav class="tabs" *ngIf="c.research">
        <button
          type="button"
          class="tab"
          *ngFor="let t of tabs; let i = index"
          [class.active]="view === t.key"
          [class.done]="i < stageIndex(c.stage)"
          [disabled]="i > stageIndex(c.stage)"
          (click)="view = t.key">
          <span class="tab-num">{{ i < stageIndex(c.stage) ? '✓' : i + 1 }}</span>
          {{ t.label }}
        </button>
      </nav>

      <!-- ============ 1. AUDIENCE ============ -->
      <ng-container *ngIf="view === 'research'">
        <ng-container *ngIf="c.research as r">

          <div class="section-head">
            <div>
              <h2 class="section-title">Who you’re talking to</h2>
              <p class="muted">A quick read on your audience and what works in your niche.</p>
            </div>

            <button
              type="button"
              class="btn btn-secondary"
              (click)="refreshAll()"
              [disabled]="!!busy">
              Refresh
            </button>
          </div>

          <section class="panel lead-panel">
            <p class="lead">{{ r.niche_summary }}</p>
          </section>

          <div class="result-grid gap-top">
            <section class="result-section">
              <h3>Your audience</h3>
              <p>{{ r.audience_profile.who }}</p>
              <p class="muted" *ngIf="r.audience_profile.active_times">
                Most active: {{ r.audience_profile.active_times }}
              </p>
            </section>

            <section class="result-section">
              <h3>What they struggle with</h3>
              <ul><li *ngFor="let x of r.audience_profile.pain_points">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>What they want</h3>
              <ul><li *ngFor="let x of r.audience_profile.motivations">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Gaps you can own</h3>
              <ul><li *ngFor="let x of r.content_gaps">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>What’s working</h3>
              <ul>
                <li *ngFor="let t of r.trending_angles">
                  <strong>{{ t.angle }}</strong> - {{ t.why_it_works }}
                </li>
              </ul>
            </section>

            <section class="result-section">
              <h3>Formats that win</h3>
              <ul><li *ngFor="let x of r.winning_formats">{{ x }}</li></ul>
            </section>
          </div>

          <details class="more panel gap-top">
            <summary>More details</summary>

            <section class="result-section">
              <h3>Content themes</h3>
              <ul>
                <li *ngFor="let p of r.content_pillars">
                  <strong>{{ p.pillar }}</strong> - {{ p.description }}
                </li>
              </ul>
            </section>

            <section class="result-section">
              <h3>What others in your niche do</h3>
              <ul><li *ngFor="let x of r.competitor_patterns">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Things to watch out for</h3>
              <ul><li *ngFor="let x of r.risks">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Assumptions we made</h3>
              <p class="muted">
                This is based on AI knowledge of your niche, not live Instagram data.
              </p>
              <ul><li *ngFor="let x of r.assumptions">{{ x }}</li></ul>
            </section>
          </details>

        </ng-container>
      </ng-container>

      <!-- ============ 2. IDEAS ============ -->
      <ng-container *ngIf="view === 'choose'">
        <div class="section-head">
          <div>
            <h2 class="section-title">Pick your idea</h2>
            <p class="muted">
              We scored each idea for your goal and audience. The best match is
              chosen for you, but you can switch anytime.
            </p>
          </div>
        </div>

        <p class="muted" *ngIf="!c.ideas.length">
          Create your content plan first to see ideas.
        </p>

        <div class="ideas-grid">
          <article
            class="panel idea-card"
            *ngFor="let idea of visibleIdeas(c)"
            [class.picked]="idea.id === c.chosen_idea_id">

            <div class="badge-row">
              <span class="badge" *ngIf="idea.id === c.recommended_idea_id">Best match</span>
              <span class="badge ok" *ngIf="idea.id === c.chosen_idea_id">✓ Selected</span>
              <span class="match">{{ idea.score }}% match</span>
            </div>

            <h3>{{ idea.title }}</h3>
            <p class="idea-hook">“{{ idea.hook }}”</p>
            <p class="muted">{{ idea.concept }}</p>

            <div class="tag-row" *ngIf="idea.format">
              <span class="tag">{{ idea.format }}</span>
            </div>

            <button
              type="button"
              class="btn"
              [class.btn-primary]="idea.id !== c.chosen_idea_id"
              [class.btn-secondary]="idea.id === c.chosen_idea_id"
              (click)="useIdea(idea.id)"
              [disabled]="!!busy || idea.id === c.chosen_idea_id">
              {{ idea.id === c.chosen_idea_id ? 'Selected' : 'Use this idea' }}
            </button>
          </article>
        </div>

        <div class="toolbar" *ngIf="c.ideas.length > 3">
          <button type="button" class="link-btn" (click)="showAllIdeas = !showAllIdeas">
            {{ showAllIdeas ? 'Show fewer ideas' : 'Show all ' + c.ideas.length + ' ideas' }}
          </button>
        </div>
      </ng-container>

      <!-- ============ 3. CALENDAR ============ -->
      <ng-container *ngIf="view === 'plan'">
        <ng-container *ngIf="c.plan as p">

          <div class="section-head">
            <div>
              <h2 class="section-title">{{ p.theme || 'Your content calendar' }}</h2>
              <p class="muted">{{ p.strategy }}</p>
            </div>
          </div>

          <section class="panel">
            <div class="cal-row" *ngFor="let item of p.items">
              <div class="day-pill">
                <span>DAY</span>
                <strong>{{ item.day }}</strong>
              </div>

              <div class="cal-body">
                <h3>{{ item.title }}</h3>
                <p class="muted">{{ item.angle }}</p>

                <div class="tag-row">
                  <span class="tag" *ngIf="item.format">{{ item.format }}</span>
                  <span class="tag" *ngIf="item.best_time">{{ item.best_time }}</span>
                </div>
              </div>
            </div>
          </section>

          <div class="toolbar">
            <span class="muted" *ngIf="p.posting_frequency">
              Suggested rhythm: {{ p.posting_frequency }}
            </span>

            <div class="seg light">
              <button
                type="button"
                class="seg-btn"
                *ngFor="let n of countOptions"
                [class.on]="postsCount === n"
                (click)="postsCount = n">
                {{ n }}
              </button>
            </div>

            <button
              type="button"
              class="btn btn-secondary"
              (click)="rebuildCalendar()"
              [disabled]="!!busy">
              Rebuild with {{ postsCount }} posts
            </button>
          </div>

        </ng-container>
      </ng-container>

      <!-- ============ 4. POSTS ============ -->
      <ng-container *ngIf="view === 'create'">

        <div class="section-head">
          <div>
            <h2 class="section-title">Your posts</h2>
            <p class="muted">Edit anything, copy it, and post. Tap a post to open it.</p>
          </div>

          <button
            type="button"
            class="btn btn-ghost"
            (click)="rewriteAll()"
            [disabled]="!!busy">
            Rewrite all
          </button>
        </div>

        <article
          class="acc"
          *ngFor="let post of c.posts; let i = index"
          [class.open]="isOpen(openPost, post.id, i)">

          <button
            type="button"
            class="acc-head"
            (click)="openPost = toggleId(openPost, post.id, i)">
            <span class="day-pill small">
              <span>DAY</span>
              <strong>{{ post.day }}</strong>
            </span>

            <span class="acc-title">
              <strong>{{ post.title }}</strong>
              <small class="muted">{{ post.format }}</small>
            </span>

            <svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
          </button>

          <div class="acc-body" *ngIf="isOpen(openPost, post.id, i)">

            <label>What to say</label>
            <textarea rows="6" [(ngModel)]="post.creative.script"></textarea>

            <label>Caption</label>
            <textarea rows="4" [(ngModel)]="post.creative.caption"></textarea>

            <label>Hashtags</label>
            <input [(ngModel)]="tags[post.id]">

            <details class="more">
              <summary>Filming guide</summary>

              <section class="result-section" *ngIf="post.creative.shot_list.length">
                <h3>Shots</h3>
                <ul><li *ngFor="let t of post.creative.shot_list">{{ t }}</li></ul>
              </section>

              <section class="result-section" *ngIf="post.creative.on_screen_text.length">
                <h3>Text on screen</h3>
                <ul><li *ngFor="let t of post.creative.on_screen_text">{{ t }}</li></ul>
              </section>

              <section class="result-section" *ngIf="post.creative.cover_text || post.creative.audio_suggestion">
                <h3>Extras</h3>
                <p *ngIf="post.creative.cover_text">Cover text: {{ post.creative.cover_text }}</p>
                <p *ngIf="post.creative.audio_suggestion">Audio: {{ post.creative.audio_suggestion }}</p>
              </section>
            </details>

            <details class="more">
              <summary>Cover image prompt</summary>

              <textarea rows="3" [(ngModel)]="post.creative.image_prompt"></textarea>

              <div class="acc-actions">
                <button
                  type="button"
                  class="btn btn-secondary"
                  (click)="copy(post.creative.image_prompt, post.id + ':img')">
                  {{ copiedKey === post.id + ':img' ? 'Copied!' : 'Copy prompt' }}
                </button>
              </div>
            </details>

            <div class="acc-actions">
              <button
                type="button"
                class="btn btn-primary"
                (click)="copyPost(post)">
                {{ copiedKey === post.id + ':post' ? 'Copied!' : 'Copy caption + hashtags' }}
              </button>

              <button
                type="button"
                class="btn btn-secondary"
                (click)="saveEdits(post)"
                [disabled]="!!busy">
                {{ busy === 'save:' + post.id ? 'Saving...' : 'Save changes' }}
              </button>

              <button
                type="button"
                class="btn btn-ghost"
                (click)="regenerate(post)"
                [disabled]="!!busy">
                {{ busy === 'regen:' + post.id ? 'Rewriting...' : 'Rewrite this post' }}
              </button>

              <span class="success-message" *ngIf="savedKey === post.id">Saved!</span>
            </div>

          </div>
        </article>

        <div class="toolbar" *ngIf="c.posts.length">
          <button type="button" class="btn btn-secondary" (click)="view = 'monitor'">
            Posted them? See your results →
          </button>
        </div>

      </ng-container>

      <!-- ============ 5. RESULTS ============ -->
      <ng-container *ngIf="view === 'monitor'">

        <div class="section-head">
          <div>
            <h2 class="section-title">How did it go?</h2>
            <p class="muted">
              Posted your Reels? Add the numbers from Instagram Insights and
              we’ll tell you what worked.
            </p>
          </div>

          <button
            type="button"
            class="btn btn-primary"
            (click)="runMonitor()"
            [disabled]="!!busy">
            {{ busy === 'monitor' ? 'Analysing...' : 'Get my results' }}
          </button>
        </div>

        <!-- Report -->
        <div class="result-view" *ngIf="c.monitor as m">
          <div class="score-card">
            <p class="muted">Campaign score</p>
            <h2>{{ m.overall_score }}/100</h2>
            <div class="score-track">
              <div class="score-fill" [style.width.%]="m.overall_score"></div>
            </div>
          </div>

          <section class="result-section">
            <h3>The short version</h3>
            <p>{{ m.summary }}</p>
            <p class="muted" *ngIf="m.top_post || m.weak_post">
              <span *ngIf="m.top_post">Best: {{ m.top_post }}</span>
              <span *ngIf="m.top_post && m.weak_post"> · </span>
              <span *ngIf="m.weak_post">Weakest: {{ m.weak_post }}</span>
            </p>
          </section>

          <div class="result-grid">
            <section class="result-section">
              <h3>What worked</h3>
              <ul><li *ngFor="let x of m.what_worked">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>What to improve</h3>
              <ul><li *ngFor="let x of m.what_didnt_work">{{ x }}</li></ul>
            </section>
          </div>

          <section class="result-section">
            <h3>Do this next</h3>
            <ul><li *ngFor="let x of m.next_actions">{{ x }}</li></ul>
          </section>

          <section class="result-section">
            <h3>Ideas for your next round</h3>
            <ul>
              <li *ngFor="let i of m.next_cycle_ideas">
                <strong>{{ i.title }}</strong> - {{ i.hook }}
                <br><span class="muted">{{ i.why }}</span>
              </li>
            </ul>
          </section>

          <details class="more panel">
            <summary>More insights</summary>

            <section class="result-section">
              <h3>What your audience is telling you</h3>
              <ul><li *ngFor="let x of m.audience_signals">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Ways to optimise</h3>
              <ul><li *ngFor="let x of m.optimizations">{{ x }}</li></ul>
            </section>
          </details>
        </div>

        <!-- Numbers -->
        <h2 class="section-title gap-top">Your numbers</h2>
        <p class="muted">Open a post and fill in what Instagram shows.</p>

        <article
          class="acc"
          *ngFor="let post of c.posts; let i = index"
          [class.open]="isOpen(openMetric, post.id, i)">

          <button
            type="button"
            class="acc-head"
            (click)="openMetric = toggleId(openMetric, post.id, i)">
            <span class="day-pill small">
              <span>DAY</span>
              <strong>{{ post.day }}</strong>
            </span>

            <span class="acc-title">
              <strong>{{ post.title }}</strong>
              <small class="muted">{{ post.engagement_rate }}% engagement</small>
            </span>

            <svg class="ico chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
          </button>

          <div class="acc-body" *ngIf="isOpen(openMetric, post.id, i)">
            <div class="metrics-input-grid gap-top">
              <div *ngFor="let f of metricFields">
                <label>{{ f.label }}</label>
                <input type="number" min="0" [(ngModel)]="post.metrics[f.key]">
              </div>
            </div>

            <div class="acc-actions">
              <button
                type="button"
                class="btn btn-secondary"
                (click)="saveMetrics(post)"
                [disabled]="!!busy">
                {{ busy === 'metrics:' + post.id ? 'Saving...' : 'Save numbers' }}
              </button>

              <span class="success-message" *ngIf="savedKey === post.id">Saved!</span>
            </div>
          </div>
        </article>

      </ng-container>

      <!-- ============ BEHIND THE SCENES ============ -->
      <details class="more panel gap-top" *ngIf="log.length">
        <summary>Behind the scenes</summary>

        <div>
          <div class="log-line" *ngFor="let e of log">
            <span><strong>{{ e.agent }}</strong> · {{ e.action }}</span>
            <span class="muted">{{ formatDate(e.at) }}<span *ngIf="e.seconds"> · {{ e.seconds }}s</span></span>
          </div>
        </div>
      </details>

    </ng-container>

    <ng-template #loadingTpl>
      <p class="muted" *ngIf="!loadError">Loading your plan...</p>
      <p class="error-message" *ngIf="loadError">{{ loadError }}</p>
    </ng-template>
  `
})
export class CampaignDetailComponent implements OnInit, OnDestroy {
  campaign: Campaign | null = null;
  log: AgentLogEntry[] = [];

  view: Stage = 'research';

  busy = '';
  error = '';
  loadError = '';

  postsCount = 5;
  countOptions = [3, 5, 7, 10];

  tags: Record<string, string> = {};

  copiedKey = '';
  savedKey = '';

  openPost = '';
  openMetric = '';
  showAllIdeas = false;

  formatDate = formatDate;

  private pollTimer: ReturnType<typeof setTimeout> | undefined;
  private destroyed = false;

  tabs: { key: Stage; label: string }[] = [
    { key: 'research', label: 'Audience' },
    { key: 'choose', label: 'Ideas' },
    { key: 'plan', label: 'Calendar' },
    { key: 'create', label: 'Posts' },
    { key: 'monitor', label: 'Results' }
  ];

  metricFields: { key: keyof Metrics; label: string }[] = [
    { key: 'views', label: 'Views' },
    { key: 'reach', label: 'Reach' },
    { key: 'likes', label: 'Likes' },
    { key: 'comments', label: 'Comments' },
    { key: 'shares', label: 'Shares' },
    { key: 'saves', label: 'Saves' },
    { key: 'followers_gained', label: 'New followers' }
  ];

  constructor(
    private route: ActivatedRoute,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';

    this.api.getCampaign(id).subscribe({
      next: campaign => {
        this.setCampaign(campaign, true);

        // If the page was reloaded while the work was running, resume.
        if (campaign.job?.status === 'running') {
          this.busy = 'resume';
          this.waitForJob(campaign, c => this.view = this.landingView(c), true);
        }
      },
      error: () => this.loadError = 'Content plan not found.'
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearTimeout(this.pollTimer);
  }

  private get id(): string {
    return this.campaign?.id ?? '';
  }

  // ---------- helpers for the template ----------

  stageIndex(stage: Stage): number {
    return this.tabs.findIndex(t => t.key === stage);
  }

  get isBuilding(): boolean {
    return ['autopilot', 'resume', 'research', 'plan', 'create']
      .includes(this.busy);
  }

  get workingText(): string {
    if (this.busy === 'monitor') return 'Analysing your results…';
    if (this.busy.startsWith('regen:')) return 'Rewriting this post…';
    return '';
  }

  buildSteps(c: Campaign): { label: string; done: boolean; active: boolean }[] {
    const steps = [
      { label: 'Studying your audience', done: !!c.research },
      { label: 'Finding ideas that fit', done: c.ideas.length > 0 },
      { label: 'Planning your calendar', done: !!c.plan },
      { label: 'Writing your posts', done: c.posts.length > 0 }
    ];

    const first = steps.findIndex(s => !s.done);

    return steps.map((s, i) => ({ ...s, active: i === first }));
  }

  visibleIdeas(c: Campaign): Idea[] {
    if (this.showAllIdeas) return c.ideas;

    const top = c.ideas.slice(0, 3);
    const chosen = c.ideas.find(i => i.id === c.chosen_idea_id);

    return chosen && !top.includes(chosen) ? [...top, chosen] : top;
  }

  // First item is open by default until the user picks something.
  isOpen(current: string, id: string, index: number): boolean {
    return current ? current === id : index === 0;
  }

  toggleId(current: string, id: string, index: number): string {
    return this.isOpen(current, id, index) ? '__none' : id;
  }

  private landingView(c: Campaign): Stage {
    return c.posts.length ? 'create' : c.stage;
  }

  // ---------- internals ----------

  private errorText(err: any, fallback: string): string {
    return typeof err?.error?.detail === 'string'
      ? err.error.detail
      : fallback;
  }

  // Re-running earlier steps replaces the posts (and any numbers entered).
  private confirmReset(): boolean {
    const posts = this.campaign?.posts ?? [];

    if (!posts.length) return true;

    const hasData = posts.some(
      p => p.metrics.views || p.metrics.reach
    );

    return confirm(
      hasData
        ? 'This will replace your posts and erase the numbers you entered. Continue?'
        : 'This will replace your current posts. Continue?'
    );
  }

  private setCampaign(campaign: Campaign, jump = false): void {
    this.campaign = campaign;

    this.log = [...campaign.agent_log].reverse();

    for (const post of campaign.posts) {
      this.tags[post.id] = post.creative.hashtags.join(' ');
    }

    if (jump) {
      this.view = this.landingView(campaign);
    }
  }

  private run(
    key: string,
    request: Observable<Campaign>,
    onSuccess: (campaign: Campaign) => void
  ): void {
    this.busy = key;
    this.error = '';

    request.subscribe({
      next: campaign => {
        this.setCampaign(campaign);
        this.waitForJob(campaign, onSuccess);
      },
      error: err => {
        this.busy = '';
        this.error = this.errorText(
          err,
          'Something went wrong. Please try again.'
        );
      }
    });
  }

  // If a background job is running, check every 3 seconds until it ends.
  private waitForJob(
    c: Campaign,
    onSuccess: (campaign: Campaign) => void,
    started = false
  ): void {
    if (this.destroyed) return;

    if (c.job?.status === 'running') {
      clearTimeout(this.pollTimer);

      this.pollTimer = setTimeout(() => {
        this.api.getCampaign(c.id).subscribe({
          next: fresh => {
            this.setCampaign(fresh);
            this.waitForJob(fresh, onSuccess, true);
          },
          // network blip: keep polling
          error: () => this.waitForJob(c, onSuccess, true)
        });
      }, 3000);

      return;
    }

    this.busy = '';

    if (started && c.job?.status === 'error') {
      this.error = c.job.error || 'Something went wrong. Please try again.';
    } else {
      onSuccess(c);
    }
  }

  // ---------- actions ----------

  // One click: runs every missing step up to the finished posts.
  autopilot(): void {
    this.run(
      'autopilot',
      this.api.autopilot(this.id, this.postsCount),
      () => this.view = 'create'
    );
  }

  useIdea(ideaId: string): void {
    if (!this.confirmReset()) return;

    this.run(
      'choose:' + ideaId,
      this.api.chooseIdea(this.id, ideaId),
      () => this.autopilot()
    );
  }

  refreshAll(): void {
    if (!this.confirmReset()) return;

    this.run(
      'research',
      this.api.runResearch(this.id),
      () => this.autopilot()
    );
  }

  rebuildCalendar(): void {
    if (!this.confirmReset()) return;

    this.run(
      'plan',
      this.api.buildPlan(this.id, this.postsCount),
      () => this.autopilot()
    );
  }

  rewriteAll(): void {
    if (!this.confirmReset()) return;

    this.run(
      'create',
      this.api.createCreatives(this.id),
      () => this.view = 'create'
    );
  }

  // ---------- post actions ----------

  saveEdits(post: Post): void {
    const hashtags = (this.tags[post.id] || '')
      .split(/\s+/)
      .filter(tag => tag)
      .map(tag => (tag.startsWith('#') ? tag : '#' + tag));

    this.savedKey = '';

    this.run(
      'save:' + post.id,
      this.api.editPost(this.id, post.id, {
        script: post.creative.script,
        caption: post.creative.caption,
        image_prompt: post.creative.image_prompt,
        hashtags
      }),
      () => this.savedKey = post.id
    );
  }

  regenerate(post: Post): void {
    this.run(
      'regen:' + post.id,
      this.api.regeneratePost(this.id, post.id),
      () => {}
    );
  }

  saveMetrics(post: Post): void {
    const m = post.metrics;

    const metrics: Metrics = {
      views: Number(m.views) || 0,
      likes: Number(m.likes) || 0,
      comments: Number(m.comments) || 0,
      shares: Number(m.shares) || 0,
      saves: Number(m.saves) || 0,
      reach: Number(m.reach) || 0,
      followers_gained: Number(m.followers_gained) || 0
    };

    this.savedKey = '';

    this.run(
      'metrics:' + post.id,
      this.api.savePostMetrics(this.id, post.id, metrics),
      () => this.savedKey = post.id
    );
  }

  runMonitor(): void {
    this.run('monitor', this.api.runMonitor(this.id), () => {});
  }

  // ---------- clipboard ----------

  copy(text: string, key: string): void {
    navigator.clipboard?.writeText(text).then(() => {
      this.copiedKey = key;
      setTimeout(() => this.copiedKey = '', 1500);
    });
  }

  copyPost(post: Post): void {
    const hashtags = (this.tags[post.id] || '').trim();

    const text = hashtags
      ? post.creative.caption + '\n\n' + hashtags
      : post.creative.caption;

    this.copy(text, post.id + ':post');
  }
}