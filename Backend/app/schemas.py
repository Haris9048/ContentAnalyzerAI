from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class MetricsIn(BaseModel):
    views: int = Field(ge=0)
    likes: int = Field(ge=0)
    comments: int = Field(ge=0)
    shares: int = Field(ge=0)
    saves: int = Field(ge=0)
    reach: int = Field(ge=0)
    followers_gained: int = Field(ge=0)


class ContentIn(BaseModel):
    video_id: str | None = None
    topic: str | None = Field(default=None, max_length=300)


# ---------------- Campaigns (multi-agent flow) ----------------

class CampaignIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    niche: str = Field(min_length=2, max_length=200)
    goal: str = Field(min_length=2, max_length=300)
    audience: str = Field(default="", max_length=300)
    brand_notes: str = Field(default="", max_length=1000)
    language: str = Field(default="English", max_length=40)


class ChooseIn(BaseModel):
    idea_id: str | None = None


class PlanIn(BaseModel):
    posts_count: int = Field(default=7, ge=1, le=10)


class CreativeEditIn(BaseModel):
    script: str | None = Field(default=None, max_length=5000)
    caption: str | None = Field(default=None, max_length=2200)
    image_prompt: str | None = Field(default=None, max_length=1500)
    hashtags: list[str] | None = Field(default=None, max_length=30)