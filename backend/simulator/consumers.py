import json
from channels.generic.websocket import AsyncWebsocketConsumer
from .engine import start_simulation

class DashboardConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # The Dashboard only cares about the final risk updates
        await self.channel_layer.group_add("risk_updates", self.channel_name)
        await self.accept()
        # Ensure simulation is running
        await start_simulation()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard("risk_updates", self.channel_name)

    async def broadcast_metrics(self, event):
        """Sends the final consolidated risk state to the browser."""
        metrics = event["metrics"]
        await self.send(text_data=json.dumps(metrics))
