from datetime import datetime, timezone
import time

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException

from ..agents import (
    research_agent,
    ideation_agent,
    planner_agent,
    creative_agent,
    monitor_agent
)
from ..analytics import calculate_engagement
from ..database import campaigns, serialize, to_oid
from ..schemas import (
    CampaignIn,
    ChooseIn,
    PlanIn,
    CreativeEditIn,
    MetricsIn
)
from ..security import get_current_user

router = APIRouter()

PLAN_KEYS = (
    "id", "day", "title", "angle",
    "format", "objective", "best_time", "pillar"
)

STALE_JOB_SECONDS = 600


# ---------------------------------------------------------------
# helpers
# ---------------------------------------------------------------

def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _empty_metrics() -> dict:
    return {
        "views": 0,
        "likes": 0,
        "comments": 0,
        "shares": 0,
        "saves": 0,
        "reach": 0,
        "followers_gained": 0
    }


def _stage(c: dict) -> str:
    if not c.get("research") or not c.get("ideas"):
        return "research"
    if not c.get("chosen_idea_id"):
        return "choose"
    if not c.get("plan"):
        return "plan"
    if not c.get("posts"):
        return "create"
    return "monitor"


def _present(c: dict) -> dict:
    out = serialize(c)
    out["stage"] = _stage(c)
    return out


def _get(campaign_id: str, user: dict) -> dict:
    oid = to_oid(campaign_id)

    campaign = campaigns.find_one({
        "_id": oid,
        "user_id": str(user["_id"])
    })

    if not campaign:
        raise HTTPException(404, "Campaign not found")

    return campaign


def _find_post(c: dict, post_id: str) -> dict:
    for post in c.get("posts", []):
        if post["id"] == post_id:
            return post

    raise HTTPException(404, "Post not found")


def _entry(agent: str, action: str, seconds: float) -> dict:
    return {
        "agent": agent,
        "action": action,
        "at": _now_iso(),
        "seconds": round(seconds, 1)
    }


def _commit(c: dict, fields: dict, entry: dict | None = None) -> None:
    fields["updated_at"] = datetime.now(timezone.utc)

    update = {"$set": fields}

    if entry:
        update["$push"] = {"agent_log": entry}

    campaigns.update_one({"_id": c["_id"]}, update)

    c.update(fields)

    if entry:
        c.setdefault("agent_log", []).append(entry)


def _call(fn, *args):
    start = time.time()

    try:
        result = fn(*args)
    except RuntimeError as error:
        raise HTTPException(
            502,
            f"AI agent failed: {str(error)[:300]}"
        )

    return result, time.time() - start


# ---------------------------------------------------------------
# background job helpers
# ---------------------------------------------------------------

def _job_running(c: dict) -> bool:
    job = c.get("job") or {}

    if job.get("status") != "running":
        return False

    return (time.time() - job.get("started", 0)) < STALE_JOB_SECONDS


def _run_job(oid, fn, *args) -> None:
    c = campaigns.find_one({"_id": oid})
    status, error = "done", None

    try:
        fn(c, *args)
    except HTTPException as e:
        status, error = "error", str(e.detail)
    except Exception as e:
        status, error = "error", str(e)[:300]

    campaigns.update_one(
        {"_id": oid},
        {"$set": {"job": {"status": status, "error": error, "started": 0}}}
    )


def _start(c: dict, background: BackgroundTasks, fn, *args) -> dict:
    if _job_running(c):
        raise HTTPException(409, "Agents are already working on this campaign")

    job = {"status": "running", "error": None, "started": time.time()}
    campaigns.update_one({"_id": c["_id"]}, {"$set": {"job": job}})
    c["job"] = job

    background.add_task(_run_job, c["_id"], fn, *args)
    return _present(c)


# ---------------------------------------------------------------
# stage runners (run in the background)
# ---------------------------------------------------------------

def _do_research(c: dict) -> None:
    research, seconds = _call(research_agent, c)

    _commit(c, {
        "research": research,
        "ideas": [],
        "recommended_idea_id": None,
        "chosen_idea_id": None,
        "plan": None,
        "posts": [],
        "monitor": None
    }, _entry(
        "Research Agent",
        "Researched niche, audience and content gaps",
        seconds
    ))

    result, seconds = _call(ideation_agent, c)

    _commit(c, {
        "ideas": result["ideas"],
        "recommended_idea_id": result["recommended_idea_id"]
    }, _entry(
        "Ideation Agent",
        f"Generated and scored {len(result['ideas'])} ideas",
        seconds
    ))


def _do_choose(c: dict, idea_id: str | None, auto: bool) -> None:
    ideas = c.get("ideas", [])

    if not ideas:
        raise HTTPException(400, "Run research first")

    idea_id = idea_id or c.get("recommended_idea_id")
    idea = next((i for i in ideas if i["id"] == idea_id), None)

    if not idea:
        raise HTTPException(400, "Idea not found")

    _commit(c, {
        "chosen_idea_id": idea["id"],
        "plan": None,
        "posts": [],
        "monitor": None
    }, _entry(
        "Strategist Agent" if auto else "You",
        f"Chose idea: {idea.get('title', '')}",
        0
    ))


def _do_plan(c: dict, posts_count: int) -> None:
    if not c.get("chosen_idea_id"):
        raise HTTPException(400, "Choose an idea first")

    idea = next(
        i for i in c["ideas"]
        if i["id"] == c["chosen_idea_id"]
    )

    plan, seconds = _call(planner_agent, c, idea, posts_count)

    _commit(c, {
        "plan": plan,
        "posts": [],
        "monitor": None
    }, _entry(
        "Planner Agent",
        f"Built a {len(plan['items'])}-post content plan",
        seconds
    ))


def _do_create(c: dict) -> None:
    if not c.get("plan"):
        raise HTTPException(400, "Build the content plan first")

    items = c["plan"]["items"]

    creatives, seconds = _call(creative_agent, c, items)

    posts = []
    for item, creative in zip(items, creatives):
        posts.append({
            **item,
            "creative": creative,
            "metrics": _empty_metrics(),
            "engagement_rate": 0
        })

    _commit(c, {
        "posts": posts,
        "monitor": None
    }, _entry(
        "Creative Agent",
        f"Created scripts, captions and image prompts for {len(posts)} posts",
        seconds
    ))


def _do_autopilot(c: dict, posts_count: int) -> None:
    if not c.get("research") or not c.get("ideas"):
        _do_research(c)

    if not c.get("chosen_idea_id"):
        _do_choose(c, None, auto=True)

    if not c.get("plan"):
        _do_plan(c, posts_count)

    if not c.get("posts"):
        _do_create(c)


def _do_regenerate(c: dict, post_id: str) -> None:
    post = _find_post(c, post_id)
    item = {key: post.get(key) for key in PLAN_KEYS}

    creatives, seconds = _call(creative_agent, c, [item])
    post["creative"] = creatives[0]

    _commit(c, {"posts": c["posts"]}, _entry(
        "Creative Agent",
        f"Regenerated creative for Day {post['day']}",
        seconds
    ))


def _posts_with_data(c: dict) -> list:
    return [
        p for p in c.get("posts", [])
        if p["metrics"].get("views", 0) or p["metrics"].get("reach", 0)
    ]


def _do_monitor(c: dict) -> None:
    with_data = _posts_with_data(c)

    report, seconds = _call(monitor_agent, c, with_data)
    report["generated_at"] = _now_iso()

    _commit(c, {"monitor": report}, _entry(
        "Monitor Agent",
        f"Analysed {len(with_data)} post(s)",
        seconds
    ))


# ---------------------------------------------------------------
# campaign CRUD
# ---------------------------------------------------------------

@router.post("")
def create_campaign(
    data: CampaignIn,
    current_user: dict = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)

    campaign = {
        "user_id": str(current_user["_id"]),
        "name": data.name.strip(),
        "platform": "instagram",
        "niche": data.niche.strip(),
        "goal": data.goal.strip(),
        "audience": data.audience.strip(),
        "brand_notes": data.brand_notes.strip(),
        "language": data.language.strip() or "English",
        "research": None,
        "ideas": [],
        "recommended_idea_id": None,
        "chosen_idea_id": None,
        "plan": None,
        "posts": [],
        "monitor": None,
        "agent_log": [],
        "job": None,
        "created_at": now,
        "updated_at": now
    }

    saved = campaigns.insert_one(campaign)
    campaign["_id"] = saved.inserted_id

    return _present(campaign)


@router.get("")
def list_campaigns(
    current_user: dict = Depends(get_current_user)
):
    cursor = campaigns.find({
        "user_id": str(current_user["_id"])
    }).sort("created_at", -1)

    return [
        {
            "id": str(c["_id"]),
            "name": c["name"],
            "niche": c["niche"],
            "goal": c["goal"],
            "stage": _stage(c),
            "posts": len(c.get("posts", [])),
            "created_at": c["created_at"].replace(tzinfo=None).isoformat() + "Z"
        }
        for c in cursor
    ]


@router.get("/{campaign_id}")
def get_campaign(
    campaign_id: str,
    current_user: dict = Depends(get_current_user)
):
    return _present(_get(campaign_id, current_user))


@router.delete("/{campaign_id}")
def delete_campaign(
    campaign_id: str,
    current_user: dict = Depends(get_current_user)
):
    campaign = _get(campaign_id, current_user)
    campaigns.delete_one({"_id": campaign["_id"]})

    return {"message": "Campaign deleted successfully"}


# ---------------------------------------------------------------
# pipeline steps (AI steps start a background job and return at once)
# ---------------------------------------------------------------

@router.post("/{campaign_id}/research")
def run_research(
    campaign_id: str,
    background: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)
    return _start(c, background, _do_research)


@router.post("/{campaign_id}/choose")
def choose_idea(
    campaign_id: str,
    data: ChooseIn,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)
    _do_choose(c, data.idea_id, auto=not data.idea_id)
    return _present(c)


@router.post("/{campaign_id}/plan")
def build_plan(
    campaign_id: str,
    data: PlanIn,
    background: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)

    if not c.get("chosen_idea_id"):
        raise HTTPException(400, "Choose an idea first")

    return _start(c, background, _do_plan, data.posts_count)


@router.post("/{campaign_id}/create")
def create_creatives(
    campaign_id: str,
    background: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)

    if not c.get("plan"):
        raise HTTPException(400, "Build the content plan first")

    return _start(c, background, _do_create)


@router.post("/{campaign_id}/autopilot")
def autopilot(
    campaign_id: str,
    data: PlanIn,
    background: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    """Runs every missing step up to Create, in the background."""
    c = _get(campaign_id, current_user)
    return _start(c, background, _do_autopilot, data.posts_count)


# ---------------------------------------------------------------
# post-level actions
# ---------------------------------------------------------------

@router.put("/{campaign_id}/posts/{post_id}")
def edit_post(
    campaign_id: str,
    post_id: str,
    data: CreativeEditIn,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)
    post = _find_post(c, post_id)

    changes = data.model_dump(exclude_none=True)

    if "hashtags" in changes:
        changes["hashtags"] = [
            t if t.startswith("#") else "#" + t
            for t in (x.strip() for x in changes["hashtags"])
            if t and t != "#"
        ]

    post["creative"].update(changes)

    _commit(c, {"posts": c["posts"]})
    return _present(c)


@router.post("/{campaign_id}/posts/{post_id}/regenerate")
def regenerate_post(
    campaign_id: str,
    post_id: str,
    background: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)
    _find_post(c, post_id)
    return _start(c, background, _do_regenerate, post_id)


@router.put("/{campaign_id}/posts/{post_id}/metrics")
def save_post_metrics(
    campaign_id: str,
    post_id: str,
    data: MetricsIn,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)
    post = _find_post(c, post_id)

    metrics = data.model_dump()

    post["metrics"] = metrics
    post["engagement_rate"] = calculate_engagement(metrics)

    _commit(c, {"posts": c["posts"]})
    return _present(c)


# ---------------------------------------------------------------
# monitor
# ---------------------------------------------------------------

@router.post("/{campaign_id}/monitor")
def run_monitor(
    campaign_id: str,
    background: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    c = _get(campaign_id, current_user)

    if not c.get("posts"):
        raise HTTPException(400, "Create the posts first")

    if not _posts_with_data(c):
        raise HTTPException(
            400,
            "Enter metrics (views or reach) for at least one post first"
        )

    return _start(c, background, _do_monitor)