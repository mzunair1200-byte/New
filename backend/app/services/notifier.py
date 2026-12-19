"""Tell the team about new enquiries.

By default it only logs. Set NOTIFY_WEBHOOK_URL to post a short JSON message
to Slack, Discord, Make, Zapier or similar. Failures never break the request.
"""

import logging

import httpx

from app.core.config import get_settings
from app.models.enquiry import Enquiry

log = logging.getLogger(__name__)


async def notify_new_enquiry(enquiry: Enquiry) -> None:
    summary = f"New {enquiry.service} enquiry from {enquiry.name} ({enquiry.source})"
    log.info(summary)
    url = get_settings().notify_webhook_url
    if not url:
        return
    payload = {
        "text": summary,  # Slack-style
        "content": summary,  # Discord-style
        "enquiry": {
            "id": enquiry.id,
            "name": enquiry.name,
            "service": enquiry.service,
            "package": enquiry.package,
            "event_date": enquiry.event_date,
            "budget": enquiry.budget,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            await client.post(url, json=payload)
    except httpx.HTTPError as exc:
        log.warning("Enquiry webhook failed: %s", exc)
