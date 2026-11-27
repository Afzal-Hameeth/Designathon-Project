from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status

from repositories import circular_repository, event_repository
from schemas.circular_api import EventOut
from services.circulars.pipeline import TERMINAL_STAGES

router = APIRouter(tags=["circulars"])


@router.websocket("/ws/circulars/{circular_id}")
async def circular_progress(websocket: WebSocket, circular_id: int):
    """Replays the stored progress events of a circular, then streams live ones until processing ends."""
    circular = await circular_repository.get(circular_id)
    if circular is None:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason=f"Circular {circular_id} not found")
        return

    await websocket.accept()
    broker = websocket.app.state.progress_broker
    queue = broker.subscribe(circular_id)
    try:
        last_id = 0
        for event in await event_repository.list_for_circular(circular_id):
            await websocket.send_json({"circular_id": circular_id, **EventOut.model_validate(event).model_dump(mode="json")})
            last_id = event.id

        service = websocket.app.state.circular_service
        finished = not service.is_processing(circular_id)
        while not finished:
            event = await queue.get()
            if event["id"] <= last_id:
                continue
            await websocket.send_json(event)
            finished = event["stage"] in TERMINAL_STAGES
        await websocket.close()
    except WebSocketDisconnect:
        pass
    finally:
        broker.unsubscribe(circular_id, queue)
