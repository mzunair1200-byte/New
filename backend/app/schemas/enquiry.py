"""Request and response shapes for enquiries."""

import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

Service = Literal["tech", "media", "events", "combo"]
Status = Literal["new", "contacted", "won", "lost", "spam"]


def _blank_to_none(v: object) -> object:
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v


class EnquiryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=40)
    service: Service
    package: str | None = Field(default=None, max_length=80)
    event_date: str | None = Field(default=None, max_length=20)
    budget: str | None = Field(default=None, max_length=60)
    message: str = Field(min_length=10, max_length=4000)
    source: Literal["contact_form", "assistant"] = "contact_form"
    # Honeypot: a hidden field that only bots fill in.
    website: str | None = Field(default=None, max_length=200)

    @field_validator("email", "phone", "package", "event_date", "budget", "website", mode="before")
    @classmethod
    def blank_to_none(cls, v: object) -> object:
        return _blank_to_none(v)

    @field_validator("name", "message", mode="before")
    @classmethod
    def strip(cls, v: object) -> object:
        return v.strip() if isinstance(v, str) else v

    @field_validator("phone")
    @classmethod
    def valid_phone(cls, v: str | None) -> str | None:
        if v is None:
            return v
        if not re.fullmatch(r"[+\d\s()\-]{7,40}", v) or len(re.sub(r"\D", "", v)) < 7:
            raise ValueError("This phone number doesn't look right.")
        return v

    @model_validator(mode="after")
    def need_a_way_to_reply(self) -> "EnquiryCreate":
        if not self.email and not self.phone:
            raise ValueError("Add an email or a phone number so we can reply.")
        return self


class EnquiryCreated(BaseModel):
    id: str
    message: str


class EnquiryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    created_at: datetime
    name: str
    email: str | None
    phone: str | None
    service: str
    package: str | None
    event_date: str | None
    budget: str | None
    message: str
    source: str
    status: str
    notes: str | None


class EnquiryUpdate(BaseModel):
    status: Status | None = None
    notes: str | None = Field(default=None, max_length=4000)


class EnquiryPage(BaseModel):
    total: int
    items: list[EnquiryOut]


class EnquiryStats(BaseModel):
    total: int
    by_status: dict[str, int]
    by_service: dict[str, int]
    last_7_days: int
