"""
Multi-agent layer for GrowthLens.

Each agent is a focused Gemini prompt with its own role, input and a
normalised JSON output. The router orchestrates them in sequence:

Research -> Ideation -> (Choose) -> Planner -> Creative -> Publisher -> Monitor
"""

import json

from .gemini_service import generate_text, parse_json_response


class AgentError(RuntimeError):
    """Raised when an agent returns unusable output."""


NO_LIVE_DATA = (
    "IMPORTANT: You have no live access to the web, Instagram or any trend "
    "tool. Use your general knowledge of the niche and platform best "
    "practices. Never invent statistics, follower counts or real competitor "
    "account names. If something is an assumption, say so."
)


# ---------------------------------------------------------------
# helpers
# ---------------------------------------------------------------

def _s(value, default=""):
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return str(value)
    return default


def _l(value):
    if not isinstance(value, list):
        return []
    return [t for t in (_s(x) for x in value) if t]


def _objs(value, keys):
    if not isinstance(value, list):
        return []

    out = []
    for item in value:
        if isinstance(item, dict):
            row = {k: _s(item.get(k)) for k in keys}
            if any(row.values()):
                out.append(row)
    return out


def _int(value, default=0, low=0, high=100):
    try:
        number = int(float(value))
    except (TypeError, ValueError):
        number = default
    return max(low, min(high, number))


def _json(prompt: str) -> dict:
    raw = generate_text(prompt)

    try:
        data = parse_json_response(raw)
    except json.JSONDecodeError:
        start, end = raw.find("{"), raw.rfind("}")

        if start == -1 or end <= start:
            raise AgentError(
                "The agent returned an invalid response. Please try again."
            )

        try:
            data = json.loads(raw[start:end + 1])
        except json.JSONDecodeError:
            raise AgentError(
                "The agent returned an invalid response. Please try again."
            )

    if not isinstance(data, dict):
        raise AgentError(
            "The agent returned an invalid response. Please try again."
        )

    return data


def _brief(c: dict) -> str:
    return json.dumps(
        {
            "campaign": c.get("name"),
            "platform": "Instagram Reels",
            "niche": c.get("niche"),
            "goal": c.get("goal"),
            "target_audience": c.get("audience") or "not specified",
            "brand_notes": c.get("brand_notes") or "none",
            "language": c.get("language") or "English"
        },
        indent=2,
        ensure_ascii=False
    )


# ---------------------------------------------------------------
# 1. RESEARCH AGENT
# ---------------------------------------------------------------

def research_agent(c: dict) -> dict:
    prompt = f"""
You are a social media research analyst for Instagram Reels.

{NO_LIVE_DATA}

CAMPAIGN BRIEF:
{_brief(c)}

Research this niche and audience. Keep every list to 3-5 specific items.

Return valid JSON:
{{
  "niche_summary": "",
  "audience_profile": {{
    "who": "",
    "pain_points": [],
    "motivations": [],
    "active_times": ""
  }},
  "trending_angles": [{{"angle": "", "why_it_works": ""}}],
  "content_pillars": [{{"pillar": "", "description": ""}}],
  "winning_formats": [],
  "competitor_patterns": [],
  "content_gaps": [],
  "risks": [],
  "assumptions": []
}}

Return only valid JSON.
"""

    d = _json(prompt)
    ap = d.get("audience_profile")
    ap = ap if isinstance(ap, dict) else {}

    return {
        "niche_summary": _s(d.get("niche_summary")),
        "audience_profile": {
            "who": _s(ap.get("who")),
            "pain_points": _l(ap.get("pain_points")),
            "motivations": _l(ap.get("motivations")),
            "active_times": _s(ap.get("active_times"))
        },
        "trending_angles": _objs(
            d.get("trending_angles"), ["angle", "why_it_works"]
        ),
        "content_pillars": _objs(
            d.get("content_pillars"), ["pillar", "description"]
        ),
        "winning_formats": _l(d.get("winning_formats")),
        "competitor_patterns": _l(d.get("competitor_patterns")),
        "content_gaps": _l(d.get("content_gaps")),
        "risks": _l(d.get("risks")),
        "assumptions": _l(d.get("assumptions"))
    }


# ---------------------------------------------------------------
# 2. IDEATION AGENT (generates + scores, recommends one)
# ---------------------------------------------------------------

def ideation_agent(c: dict) -> dict:
    prompt = f"""
You are a senior Instagram Reels content strategist.

CAMPAIGN BRIEF:
{_brief(c)}

RESEARCH:
{json.dumps(c.get("research"), ensure_ascii=False)}

Generate 8 distinct campaign ideas. Each idea is a repeatable series or angle
that can carry a week of Reels, not a single post.

Score each idea 0-100 for fit with the goal, audience, research gaps,
originality and production effort. Be honest and spread the scores.

Return valid JSON:
{{
  "ideas": [
    {{
      "title": "",
      "hook": "",
      "concept": "",
      "format": "",
      "cta": "",
      "pillar": "",
      "score": 0,
      "reasoning": ""
    }}
  ]
}}

Return only valid JSON.
"""

    data = _json(prompt)
    raw_ideas = data.get("ideas")

    if not isinstance(raw_ideas, list):
        raise AgentError("The ideation agent returned no ideas.")

    ideas = []
    for n, raw in enumerate(raw_ideas[:10], start=1):
        if not isinstance(raw, dict):
            continue

        ideas.append({
            "id": f"idea_{n}",
            "title": _s(raw.get("title"), f"Idea {n}"),
            "hook": _s(raw.get("hook")),
            "concept": _s(raw.get("concept")),
            "format": _s(raw.get("format")),
            "cta": _s(raw.get("cta")),
            "pillar": _s(raw.get("pillar")),
            "score": _int(raw.get("score")),
            "reasoning": _s(raw.get("reasoning"))
        })

    if not ideas:
        raise AgentError("The ideation agent returned no ideas.")

    ideas.sort(key=lambda i: i["score"], reverse=True)

    return {
        "ideas": ideas,
        "recommended_idea_id": ideas[0]["id"]
    }


# ---------------------------------------------------------------
# 3. PLANNER AGENT
# ---------------------------------------------------------------

def planner_agent(c: dict, idea: dict, posts_count: int) -> dict:
    research = c.get("research") or {}

    prompt = f"""
You are a content planner for Instagram Reels.

CAMPAIGN BRIEF:
{_brief(c)}

AUDIENCE AND PILLARS:
{json.dumps({
    "audience": research.get("audience_profile"),
    "pillars": research.get("content_pillars")
}, ensure_ascii=False)}

CHOSEN IDEA:
{json.dumps(idea, ensure_ascii=False)}

Build a content calendar with exactly {posts_count} Reels that develop the
chosen idea.

Rules:
- Vary formats and objectives (awareness, engagement, conversion) in line
  with the campaign goal.
- "day" is the day number in the campaign (1 = first day).
- Each post must have a different angle.

Return valid JSON:
{{
  "theme": "",
  "strategy": "",
  "posting_frequency": "",
  "items": [
    {{
      "day": 1,
      "title": "",
      "angle": "",
      "format": "",
      "objective": "",
      "best_time": "",
      "pillar": ""
    }}
  ]
}}

Return only valid JSON.
"""

    data = _json(prompt)
    raw_items = data.get("items")

    if not isinstance(raw_items, list):
        raise AgentError("The planner returned an empty plan.")

    items = []
    for n, raw in enumerate(raw_items[:posts_count], start=1):
        if not isinstance(raw, dict):
            continue

        items.append({
            "id": f"post_{len(items) + 1}",
            "day": _int(raw.get("day"), n, 1, 365),
            "title": _s(raw.get("title"), f"Post {n}"),
            "angle": _s(raw.get("angle")),
            "format": _s(raw.get("format")),
            "objective": _s(raw.get("objective")),
            "best_time": _s(raw.get("best_time")),
            "pillar": _s(raw.get("pillar"))
        })

    if not items:
        raise AgentError("The planner returned an empty plan.")

    return {
        "theme": _s(data.get("theme")),
        "strategy": _s(data.get("strategy")),
        "posting_frequency": _s(data.get("posting_frequency")),
        "items": items
    }


# ---------------------------------------------------------------
# 4. CREATIVE AGENT
# ---------------------------------------------------------------

def _creative(raw) -> dict:
    raw = raw if isinstance(raw, dict) else {}

    tags = []
    for tag in _l(raw.get("hashtags")):
        tag = tag.replace(" ", "")
        if tag and tag != "#":
            tags.append(tag if tag.startswith("#") else "#" + tag)

    return {
        "script": _s(raw.get("script")),
        "on_screen_text": _l(raw.get("on_screen_text")),
        "shot_list": _l(raw.get("shot_list")),
        "caption": _s(raw.get("caption")),
        "hashtags": tags[:15],
        "cover_text": _s(raw.get("cover_text")),
        "image_prompt": _s(raw.get("image_prompt")),
        "audio_suggestion": _s(raw.get("audio_suggestion"))
    }


def creative_agent(c: dict, items: list) -> list:
    research = c.get("research") or {}

    prompt = f"""
You are an expert Instagram Reels scriptwriter and creative director.

CAMPAIGN BRIEF:
{_brief(c)}

AUDIENCE:
{json.dumps(research.get("audience_profile"), ensure_ascii=False)}

POSTS TO PRODUCE:
{json.dumps(items, ensure_ascii=False, indent=2)}

For every post, produce a production-ready creative package.

Rules:
- Write script and caption in the campaign language ("{c.get("language") or "English"}").
- Script: spoken, conversational, 20-40 seconds (about 60-110 words), with a
  strong hook in the first 3 seconds and a clear call to action at the end.
- on_screen_text: short text overlays in order.
- shot_list: simple, shootable shots in order.
- caption: engaging, under 2200 characters, ends with a call to action.
- hashtags: 8-12 relevant hashtags.
- image_prompt: a detailed prompt for an AI image generator for the cover or
  thumbnail (subject, style, lighting, composition). No text in the image, no
  real people, no brand logos.
- Return one creative per post, in the same order, with the same "id".

Return valid JSON:
{{
  "creatives": [
    {{
      "id": "post_1",
      "script": "",
      "on_screen_text": [],
      "shot_list": [],
      "caption": "",
      "hashtags": [],
      "cover_text": "",
      "image_prompt": "",
      "audio_suggestion": ""
    }}
  ]
}}

Return only valid JSON.
"""

    data = _json(prompt)
    raw_list = data.get("creatives")

    if not isinstance(raw_list, list) or not raw_list:
        raise AgentError("The creative agent returned nothing.")

    by_id = {
        str(r.get("id")): r
        for r in raw_list
        if isinstance(r, dict)
    }

    aligned = []
    for index, item in enumerate(items):
        found = by_id.get(item["id"])

        if found is None and index < len(raw_list):
            found = raw_list[index]

        aligned.append(_creative(found))

    if not any(a["script"] or a["caption"] for a in aligned):
        raise AgentError("The creative agent returned empty creatives.")

    return aligned


# ---------------------------------------------------------------
# 6. MONITOR AGENT
# ---------------------------------------------------------------

def monitor_agent(c: dict, posts: list) -> dict:
    payload = [
        {
            "id": p["id"],
            "day": p.get("day"),
            "title": p.get("title"),
            "format": p.get("format"),
            "pillar": p.get("pillar"),
            "objective": p.get("objective"),
            "hook_text": (p["creative"].get("script") or "")[:160],
            "metrics": p.get("metrics"),
            "engagement_rate_percent": p.get("engagement_rate")
        }
        for p in posts
    ]

    prompt = f"""
You are an Instagram performance analyst.

CAMPAIGN BRIEF:
{_brief(c)}

PLAN THEME AND STRATEGY:
{json.dumps({
    "theme": (c.get("plan") or {}).get("theme"),
    "strategy": (c.get("plan") or {}).get("strategy")
}, ensure_ascii=False)}

PUBLISHED POSTS WITH REAL METRICS:
{json.dumps(payload, ensure_ascii=False, indent=2)}

Compare the posts against each other and against the campaign goal.

Rules:
- Use only the supplied numbers. Do not invent data.
- With few posts the sample is small: say so and do not claim causation.
- Be specific and practical.
- overall_score is 0-100 against the campaign goal.

Return valid JSON:
{{
  "summary": "",
  "overall_score": 0,
  "top_post": "",
  "weak_post": "",
  "what_worked": [],
  "what_didnt_work": [],
  "audience_signals": [],
  "optimizations": [],
  "next_actions": [],
  "next_cycle_ideas": [{{"title": "", "hook": "", "why": ""}}]
}}

Return only valid JSON.
"""

    d = _json(prompt)

    return {
        "summary": _s(d.get("summary")),
        "overall_score": _int(d.get("overall_score")),
        "top_post": _s(d.get("top_post")),
        "weak_post": _s(d.get("weak_post")),
        "what_worked": _l(d.get("what_worked")),
        "what_didnt_work": _l(d.get("what_didnt_work")),
        "audience_signals": _l(d.get("audience_signals")),
        "optimizations": _l(d.get("optimizations")),
        "next_actions": _l(d.get("next_actions")),
        "next_cycle_ideas": _objs(
            d.get("next_cycle_ideas"), ["title", "hook", "why"]
        )
    }