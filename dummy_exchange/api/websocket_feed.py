import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import List, Set
from core.base_provider import BaseExchangeProvider

router = APIRouter(tags=["Exchange WebSocket Feeds"])


class ConnectionManager:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.add(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.discard(websocket)

    async def broadcast(self, message: dict):
        if not self.active_connections:
            return
        dead = []
        payload = json.dumps(message)
        for conn in self.active_connections:
            try:
                await conn.send_text(payload)
            except Exception:
                dead.append(conn)
        for d in dead:
            self.active_connections.discard(d)


manager = ConnectionManager()


@router.websocket("/ws/ticks")
async def websocket_tick_feed(websocket: WebSocket):
    """
    Real-time streaming ticker feed.
    Broadcasts live Level 1 and Level 2 market ticks.
    """
    await manager.connect(websocket)
    try:
        # Acknowledge connection
        await websocket.send_text(json.dumps({
            "type": "CONNECTION_ESTABLISHED",
            "message": "Connected to Dummy Exchange Market Data Stream (NSE/BSE Broadcast Simulator)",
        }))

        while True:
            # Keep receiving client subscription messages if any
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                action = msg.get("action")
                if action == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG"}))
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
