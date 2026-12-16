"""Flux Server-Sent Events : prévient le navigateur dès que des données qui le concernent changent."""

import asyncio
import json
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse

from app.deps import SettingsDep
from app.errors import Unauthorized
from app.services import auth as auth_service

router = APIRouter(tags=["events"])


def stream_user_id(request: Request, settings: SettingsDep) -> str:
    """Authentifie le flux avec une session courte, refermée aussitôt : un flux SSE dure des minutes et ne
    doit pas garder une connexion à la base ouverte pendant tout ce temps."""
    with request.app.state.session_factory() as db:
        user = auth_service.user_for_token(db, request.cookies.get(settings.session_cookie_name))
        if user is None:
            raise Unauthorized("Authentification requise.")
        return user.id


def _event(name: str, data: dict) -> str:
    return f"event: {name}\ndata: {json.dumps(data, separators=(',', ':'))}\n\n"


@router.get("/events")
async def stream_events(
    request: Request,
    user_id: Annotated[str, Depends(stream_user_id)],
    settings: SettingsDep,
    client_id: Annotated[str | None, Query(alias="clientId", max_length=64)] = None,
) -> StreamingResponse:
    broker = request.app.state.broker

    async def generate() -> AsyncIterator[str]:
        subscription = broker.subscribe(user_id, client_id)
        loop = asyncio.get_running_loop()
        deadline = loop.time() + settings.sse_max_lifetime_seconds
        try:
            yield "retry: 3000\n\n"  # délai de reconnexion du navigateur (ms)
            # « ready » n'est envoyé qu'une fois l'abonnement actif : le client recharge alors tout, sans
            # risquer de rater un changement survenu entre l'ouverture de la connexion et l'abonnement.
            yield _event("ready", {})
            while (remaining := deadline - loop.time()) > 0:
                payload = await subscription.next(min(settings.sse_heartbeat_seconds, remaining))
                if payload is None:
                    yield ": ping\n\n"
                else:
                    yield _event("change", payload.to_json())
        finally:
            broker.unsubscribe(subscription)

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},  # pas de tampon nginx
    )
