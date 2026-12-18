import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ApiService } from '../../core/api.service';
import {
  AgentLogEntry,
  Campaign,
  Metrics,
  Post,
  Stage
} from '../../core/models';
import { formatDate } from '../../core/utils';

@Component({
  selector: 'app-campaign-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styles: [`
    .stepper {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 22px;
    }
    .step {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 11px;
      background: #fff;
      text-align: left;
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
    }
    .step small { font-size: 10px; font-weight: 500; }
    .step-num {
      width: 22px;
      height: 22px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: #eceaf5;
      font-size: 11px;
    }
    .step.done .step-num { background: var(--green); color: #fff; }
    .step.current .step-num { background: var(--primary); color: #fff; }
    .step.active { border-color: var(--primary); color: var(--text); }
    .step:disabled { opacity: 0.5; cursor: not-allowed; }
    .badge {
      display: inline-block;
      background: #eeecff;
      color: var(--primary);
      border-radius: 20px;
      padding: 4px 10px;
      font-size: 10px;
      font-weight: 800;
      margin-left: 6px;
    }
    .badge.ok { background: #e6f6ee; color: var(--green); }
    .idea-card.picked { border-color: var(--primary); }
    .idea-card .btn { margin-top: 12px; }
    .lbl { font-size: 10px; font-weight: 800; color: var(--primary); }
    .post-card { margin-top: 18px; }
    .post-card textarea { margin-bottom: 6px; }
    .gap-top { margin-top: 18px; }
    @media (max-width: 700px) {
      .stepper { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
  `],
  template: `
    <ng-container *ngIf="campaign as c; else loadingTpl">

      <div class="page-header">
        <div>
          <a routerLink="/campaigns" class="text-link">← All campaigns</a>
          <h1>{{ c.name }}</h1>
          <p class="muted">{{ c.niche }} · Goal: {{ c.goal }}</p>
        </div>

        <div class="button-row" *ngIf="stageIndex(c.stage) < 4">
          <select [(ngModel)]="postsCount" style="width:auto">
            <option *ngFor="let n of countOptions" [ngValue]="n">{{ n }} posts</option>
          </select>

          <button
            class="btn btn-primary"
            (click)="autopilot()"
            [disabled]="!!busy">
            {{ (busy === 'autopilot' || busy === 'resume') ? 'Agents working...' : '⚡ Run agents (autopilot)' }}
          </button>
        </div>
      </div>

      <!-- Pipeline stepper -->
      <div class="stepper">
        <button
          *ngFor="let s of stages; let i = index"
          class="step"
          [class.done]="i < stageIndex(c.stage)"
          [class.current]="i === stageIndex(c.stage)"
          [class.active]="view === s.key"
          [disabled]="i > stageIndex(c.stage)"
          (click)="view = s.key">
          <span class="step-num">{{ i < stageIndex(c.stage) ? '✓' : i + 1 }}</span>
          <span>{{ s.label }}</span>
          <small>{{ s.agent }}</small>
        </button>
      </div>

      <p class="error-message" *ngIf="error">{{ error }}</p>
      <p class="muted small-note" *ngIf="busy">
        An agent is working. This can take a few minutes. Results appear
        below as each step finishes...
      </p>

      <!-- ============ 1. RESEARCH ============ -->
      <section class="panel" *ngIf="view === 'research'">
        <div class="section-heading">
          <div>
            <p class="eyebrow">STEP 1 · RESEARCH + IDEATION</p>
            <h2>Research Agent</h2>
            <p class="muted">
              Maps your niche, audience, pillars and gaps. The Ideation Agent
              then proposes and scores ideas.
            </p>
          </div>

          <button
            class="btn btn-primary"
            (click)="runResearch()"
            [disabled]="!!busy">
            {{ busy === 'research' ? 'Researching...' : (c.research ? '↻ Re-run research' : '✧ Run research') }}
          </button>
        </div>

        <p class="muted small-note">
          Agents use AI knowledge of your niche, not live Instagram data.
          Assumptions are listed in the report.
        </p>

        <div class="result-view" *ngIf="c.research as r">
          <section class="result-section">
            <h3>Niche summary</h3>
            <p>{{ r.niche_summary }}</p>
          </section>

          <div class="result-grid">
            <section class="result-section">
              <h3>Audience</h3>
              <p>{{ r.audience_profile.who }}</p>
              <p class="muted">Most active: {{ r.audience_profile.active_times }}</p>
              <span class="lbl">PAIN POINTS</span>
              <ul><li *ngFor="let x of r.audience_profile.pain_points">{{ x }}</li></ul>
              <span class="lbl">MOTIVATIONS</span>
              <ul><li *ngFor="let x of r.audience_profile.motivations">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Trending angles</h3>
              <ul>
                <li *ngFor="let t of r.trending_angles">
                  <strong>{{ t.angle }}</strong> - {{ t.why_it_works }}
                </li>
              </ul>
            </section>

            <section class="result-section">
              <h3>Content pillars</h3>
              <ul>
                <li *ngFor="let p of r.content_pillars">
                  <strong>{{ p.pillar }}</strong> - {{ p.description }}
                </li>
              </ul>
            </section>

            <section class="result-section">
              <h3>Winning formats</h3>
              <ul><li *ngFor="let x of r.winning_formats">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Competitor patterns</h3>
              <ul><li *ngFor="let x of r.competitor_patterns">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Content gaps</h3>
              <ul><li *ngFor="let x of r.content_gaps">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Risks</h3>
              <ul><li *ngFor="let x of r.risks">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Assumptions</h3>
              <ul><li *ngFor="let x of r.assumptions">{{ x }}</li></ul>
            </section>
          </div>
        </div>
      </section>

      <!-- ============ 2. CHOOSE ============ -->
      <section class="panel" *ngIf="view === 'choose'">
        <div class="section-heading">
          <div>
            <p class="eyebrow">STEP 2 · CHOOSE</p>
            <h2>Pick the idea to run with</h2>
            <p class="muted">
              Ideas are scored by the Ideation Agent. Pick one yourself or let
              the Strategist take the top-scoring idea.
            </p>
          </div>

          <button
            class="btn btn-secondary"
            (click)="choose(null)"
            [disabled]="!!busy || !c.ideas.length">
            {{ busy === 'choose:auto' ? 'Choosing...' : '★ Let the agent choose' }}
          </button>
        </div>

        <p class="muted" *ngIf="!c.ideas.length">Run research first to get ideas.</p>

        <div class="ideas-grid">
          <article
            class="panel idea-card"
            *ngFor="let idea of c.ideas"
            [class.picked]="idea.id === c.chosen_idea_id">

            <span class="idea-number">SCORE {{ idea.score }}/100</span>
            <span class="badge" *ngIf="idea.id === c.recommended_idea_id">★ Recommended</span>
            <span class="badge ok" *ngIf="idea.id === c.chosen_idea_id">✓ Chosen</span>

            <h3>{{ idea.title }}</h3>

            <div class="idea-part"><small>HOOK</small><p>{{ idea.hook }}</p></div>
            <div class="idea-part"><small>CONCEPT</small><p>{{ idea.concept }}</p></div>
            <div class="idea-part"><small>FORMAT</small><p>{{ idea.format }}</p></div>
            <div class="idea-part"><small>CALL TO ACTION</small><p>{{ idea.cta }}</p></div>
            <div class="idea-part"><small>WHY THIS SCORE</small><p>{{ idea.reasoning }}</p></div>

            <button
              class="btn"
              [class.btn-primary]="idea.id !== c.chosen_idea_id"
              [class.btn-secondary]="idea.id === c.chosen_idea_id"
              (click)="choose(idea.id)"
              [disabled]="!!busy || idea.id === c.chosen_idea_id">
              {{ idea.id === c.chosen_idea_id ? 'Chosen' : 'Choose this idea' }}
            </button>
          </article>
        </div>
      </section>

      <!-- ============ 3. PLAN ============ -->
      <section class="panel" *ngIf="view === 'plan'">
        <div class="section-heading">
          <div>
            <p class="eyebrow">STEP 3 · PLAN</p>
            <h2>Planner Agent</h2>
            <p class="muted">Turns the chosen idea into a content calendar.</p>
          </div>

          <div class="button-row">
            <select [(ngModel)]="postsCount" style="width:auto">
              <option *ngFor="let n of countOptions" [ngValue]="n">{{ n }} posts</option>
            </select>

            <button
              class="btn btn-primary"
              (click)="buildPlan()"
              [disabled]="!!busy">
              {{ busy === 'plan' ? 'Planning...' : (c.plan ? '↻ Rebuild plan' : '✧ Build plan') }}
            </button>
          </div>
        </div>

        <ng-container *ngIf="c.plan as p">
          <section class="result-section">
            <h3>{{ p.theme }}</h3>
            <p>{{ p.strategy }}</p>
            <p class="muted">Cadence: {{ p.posting_frequency }}</p>
          </section>

          <div class="ideas-grid">
            <article class="panel idea-card" *ngFor="let item of p.items">
              <span class="idea-number">DAY {{ item.day }} · {{ item.format }}</span>
              <h3>{{ item.title }}</h3>
              <div class="idea-part"><small>ANGLE</small><p>{{ item.angle }}</p></div>
              <div class="idea-part"><small>OBJECTIVE</small><p>{{ item.objective }}</p></div>
              <div class="idea-part"><small>BEST TIME</small><p>{{ item.best_time }}</p></div>
              <div class="idea-part"><small>PILLAR</small><p>{{ item.pillar }}</p></div>
            </article>
          </div>
        </ng-container>
      </section>

      <!-- ============ 4. CREATE ============ -->
      <section class="panel" *ngIf="view === 'create'">
        <div class="section-heading">
          <div>
            <p class="eyebrow">STEP 4 · CREATE</p>
            <h2>Creative Agent</h2>
            <p class="muted">
              Scripts, captions, hashtags, shot lists and AI image prompts for
              every post. Edit anything, shoot the Reels and post them on
              Instagram yourself.
            </p>
          </div>

          <div class="button-row">
            <button
              class="btn btn-primary"
              (click)="createCreatives()"
              [disabled]="!!busy">
              {{ busy === 'create' ? 'Creating...' : (c.posts.length ? '↻ Regenerate all' : '✧ Generate creatives') }}
            </button>

            <button
              class="btn btn-secondary"
              *ngIf="c.posts.length"
              (click)="view = 'monitor'">
              Go to Monitor →
            </button>
          </div>
        </div>

        <article class="panel post-card" *ngFor="let post of c.posts">
          <div class="section-heading">
            <div>
              <span class="idea-number">DAY {{ post.day }} · {{ post.format }}</span>
              <h3>{{ post.title }}</h3>
            </div>
          </div>

          <label>Script</label>
          <textarea rows="7" [(ngModel)]="post.creative.script"></textarea>

          <div class="result-grid gap-top">
            <section class="result-section">
              <h3>On-screen text</h3>
              <ul><li *ngFor="let t of post.creative.on_screen_text">{{ t }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Shot list</h3>
              <ul><li *ngFor="let t of post.creative.shot_list">{{ t }}</li></ul>
            </section>
          </div>

          <label>Caption</label>
          <textarea rows="4" [(ngModel)]="post.creative.caption"></textarea>

          <label>Hashtags</label>
          <input [(ngModel)]="tags[post.id]">

          <p class="muted">
            Cover text: {{ post.creative.cover_text }} ·
            Audio: {{ post.creative.audio_suggestion }}
          </p>

          <label>AI image prompt (cover / thumbnail)</label>
          <textarea rows="3" [(ngModel)]="post.creative.image_prompt"></textarea>

          <div class="button-row">
            <button class="btn btn-secondary" (click)="copy(post.creative.image_prompt, post.id + ':img')">
              {{ copiedKey === post.id + ':img' ? 'Copied!' : 'Copy image prompt' }}
            </button>

            <button class="btn btn-secondary" (click)="copyPost(post)">
              {{ copiedKey === post.id + ':post' ? 'Copied!' : 'Copy caption + hashtags' }}
            </button>

            <button
              class="btn btn-primary"
              (click)="saveEdits(post)"
              [disabled]="!!busy">
              {{ busy === 'save:' + post.id ? 'Saving...' : 'Save edits' }}
            </button>

            <button
              class="btn btn-secondary"
              (click)="regenerate(post)"
              [disabled]="!!busy">
              {{ busy === 'regen:' + post.id ? 'Regenerating...' : '↻ Regenerate' }}
            </button>

            <span class="success-message" *ngIf="savedKey === post.id">Saved!</span>
          </div>
        </article>
      </section>

      <!-- ============ 5. MONITOR ============ -->
      <section class="panel" *ngIf="view === 'monitor'">
        <div class="section-heading">
          <div>
            <p class="eyebrow">STEP 5 · MONITOR</p>
            <h2>Monitor Agent</h2>
            <p class="muted">
              After posting on Instagram, enter each post's numbers from
              Instagram Insights, then run the Monitor Agent.
            </p>
          </div>

          <button
            class="btn btn-primary"
            (click)="runMonitor()"
            [disabled]="!!busy">
            {{ busy === 'monitor' ? 'Analysing...' : '✧ Run Monitor Agent' }}
          </button>
        </div>

        <p class="muted small-note">
          Posts with no views or reach are skipped by the Monitor Agent.
        </p>

        <div class="video-metrics-list">
          <article class="panel" *ngFor="let post of c.posts">
            <div class="metrics-card-header">
              <div>
                <h2>Day {{ post.day }} · {{ post.title }}</h2>
              </div>
              <span class="engagement-pill">{{ post.engagement_rate }}% engagement</span>
            </div>

            <div class="metrics-input-grid">
              <div *ngFor="let f of metricFields">
                <label>{{ f.label }}</label>
                <input type="number" min="0" [(ngModel)]="post.metrics[f.key]">
              </div>
            </div>

            <div class="metrics-card-footer">
              <span class="success-message" *ngIf="savedKey === post.id">Metrics saved!</span>
              <button
                class="btn btn-secondary"
                (click)="saveMetrics(post)"
                [disabled]="!!busy">
                {{ busy === 'metrics:' + post.id ? 'Saving...' : 'Save metrics' }}
              </button>
            </div>
          </article>
        </div>

        <div class="result-view gap-top" *ngIf="c.monitor as m">
          <div class="score-card">
            <p class="muted">Campaign performance score</p>
            <h2>{{ m.overall_score }}/100</h2>
            <div class="score-track">
              <div class="score-fill" [style.width.%]="m.overall_score"></div>
            </div>
          </div>

          <section class="result-section">
            <h3>Summary</h3>
            <p>{{ m.summary }}</p>
            <p class="muted">Best: {{ m.top_post }} · Weakest: {{ m.weak_post }}</p>
          </section>

          <div class="result-grid">
            <section class="result-section">
              <h3>What worked</h3>
              <ul><li *ngFor="let x of m.what_worked">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>What didn't work</h3>
              <ul><li *ngFor="let x of m.what_didnt_work">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Audience signals</h3>
              <ul><li *ngFor="let x of m.audience_signals">{{ x }}</li></ul>
            </section>

            <section class="result-section">
              <h3>Optimizations</h3>
              <ul><li *ngFor="let x of m.optimizations">{{ x }}</li></ul>
            </section>
          </div>

          <section class="result-section">
            <h3>Next actions</h3>
            <ul><li *ngFor="let x of m.next_actions">{{ x }}</li></ul>
          </section>

          <section class="result-section">
            <h3>Ideas for the next cycle</h3>
            <ul>
              <li *ngFor="let i of m.next_cycle_ideas">
                <strong>{{ i.title }}</strong> - {{ i.hook }}
                <br><span class="muted">{{ i.why }}</span>
              </li>
            </ul>
          </section>
        </div>
      </section>

      <!-- ============ AGENT LOG ============ -->
      <section class="panel result-panel" *ngIf="log.length">
        <div class="section-heading">
          <h2>Agent activity</h2>
        </div>

        <div class="recent-list">
          <div class="recent-item" *ngFor="let e of log">
            <div class="video-icon">⚙</div>

            <div class="recent-info">
              <strong>{{ e.agent }}</strong>
              <small>{{ e.action }} · {{ formatDate(e.at) }}</small>
            </div>

            <div class="recent-views" *ngIf="e.seconds">{{ e.seconds }}s</div>
          </div>
        </div>
      </section>

    </ng-container>

    <ng-template #loadingTpl>
      <p class="muted" *ngIf="!loadError">Loading campaign...</p>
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

  postsCount = 7;
  countOptions = [3, 5, 7, 10];

  tags: Record<string, string> = {};

  copiedKey = '';
  savedKey = '';

  formatDate = formatDate;

  private pollTimer: ReturnType<typeof setTimeout> | undefined;
  private destroyed = false;

  stages: { key: Stage; label: string; agent: string }[] = [
    { key: 'research', label: 'Research', agent: 'Research + Ideation' },
    { key: 'choose', label: 'Choose', agent: 'You or Strategist' },
    { key: 'plan', label: 'Plan', agent: 'Planner Agent' },
    { key: 'create', label: 'Create', agent: 'Creative Agent' },
    { key: 'monitor', label: 'Monitor', agent: 'Monitor Agent' }
  ];

  metricFields: { key: keyof Metrics; label: string }[] = [
    { key: 'views', label: 'Views' },
    { key: 'likes', label: 'Likes' },
    { key: 'comments', label: 'Comments' },
    { key: 'shares', label: 'Shares' },
    { key: 'saves', label: 'Saves' },
    { key: 'reach', label: 'Reach' },
    { key: 'followers_gained', label: 'Followers gained' }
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

        // If the page was reloaded while agents were running, resume polling.
        if (campaign.job?.status === 'running') {
          this.busy = 'resume';
          this.waitForJob(campaign, c => this.view = c.stage, true);
        }
      },
      error: () => this.loadError = 'Campaign not found.'
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearTimeout(this.pollTimer);
  }

  private get id(): string {
    return this.campaign?.id ?? '';
  }

  stageIndex(stage: Stage): number {
    return this.stages.findIndex(s => s.key === stage);
  }

  private errorText(err: any, fallback: string): string {
    return typeof err?.error?.detail === 'string'
      ? err.error.detail
      : fallback;
  }

  // Re-running earlier steps wipes the posts, and the metrics with them.
  private confirmReset(): boolean {
    const hasData = this.campaign?.posts.some(
      p => p.metrics.views || p.metrics.reach
    );

    return !hasData || confirm(
      'This will erase the current posts and the metrics you entered. Continue?'
    );
  }

  private setCampaign(campaign: Campaign, jump = false): void {
    this.campaign = campaign;

    this.log = [...campaign.agent_log].reverse();

    for (const post of campaign.posts) {
      this.tags[post.id] = post.creative.hashtags.join(' ');
    }

    if (jump) {
      this.view = campaign.stage;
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

  // If the backend job is running, check every 3 seconds until it finishes.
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
      this.error = c.job.error || 'The agents failed. Please try again.';
    } else {
      onSuccess(c);
    }
  }

  // ---------- pipeline actions ----------

  runResearch(): void {
    if (!this.confirmReset()) return;

    this.run('research', this.api.runResearch(this.id), c => {
      this.view = c.stage;
    });
  }

  choose(ideaId: string | null): void {
    if (!this.confirmReset()) return;

    this.run(
      ideaId ? 'choose:' + ideaId : 'choose:auto',
      this.api.chooseIdea(this.id, ideaId),
      c => this.view = c.stage
    );
  }

  buildPlan(): void {
    if (!this.confirmReset()) return;

    this.run(
      'plan',
      this.api.buildPlan(this.id, this.postsCount),
      c => this.view = c.stage
    );
  }

  createCreatives(): void {
    if (!this.confirmReset()) return;

    this.run(
      'create',
      this.api.createCreatives(this.id),
      () => this.view = 'create'
    );
  }

  autopilot(): void {
    this.run(
      'autopilot',
      this.api.autopilot(this.id, this.postsCount),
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