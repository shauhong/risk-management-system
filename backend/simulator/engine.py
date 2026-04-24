import random
import asyncio
from datetime import datetime
from channels.layers import get_channel_layer

class PriceTicker:
    """Independent Publisher: Just sends data."""
    def __init__(self, instruments):
        self.instruments = instruments
        self.channel_layer = get_channel_layer()

    async def run(self):
        while True:
            for inst, data in self.instruments.items():
                change = random.uniform(-0.0005, 0.0005) * data["mid"]
                data["mid"] += change
                price_update = {
                    "mid": data["mid"],
                    "bid": data["mid"] - data["spread"] / 2,
                    "ask": data["mid"] + data["spread"] / 2
                }
                await self.channel_layer.group_send(
                    "market_data", 
                    {"type": "market_price_update", "instrument": inst, "data": price_update}
                )
            await asyncio.sleep(1)

class TradeSimulator:
    """Independent Subscriber & Publisher: Listens directly to the channel layer."""
    def __init__(self):
        self.channel_layer = get_channel_layer()
        self.channel_name = f"simulator_{random.randint(100, 999)}"
        self.current_prices = {}

    async def run(self):
        # 1. Register with the channel layer directly
        await self.channel_layer.group_add("market_data", self.channel_name)
        
        # 2. Start two concurrent loops: one for listening, one for trading
        await asyncio.gather(self.listen_loop(), self.trade_loop())

    async def listen_loop(self):
        """DIRECT LISTENING: Picks up messages from the channel layer."""
        while True:
            event = await self.channel_layer.receive(self.channel_name)
            if event["type"] == "market_price_update":
                self.current_prices[event["instrument"]] = event["data"]

    async def trade_loop(self):
        """Logic loop: Decides when to act based on what was heard."""
        while True:
            if self.current_prices and random.random() < 0.3:
                inst = random.choice(list(self.current_prices.keys()))
                price_data = self.current_prices[inst]
                side = random.choice(["BUY", "SELL"])
                amount = random.randint(1000, 50000)
                
                trade = {
                    "id": random.randint(100000, 999999),
                    "timestamp": datetime.now().isoformat(),
                    "client": random.choice(["Alpha", "Beta", "Gamma"]),
                    "instrument": inst,
                    "side": side,
                    "amount": amount,
                    "price": price_data["ask"] if side == "BUY" else price_data["bid"],
                }
                await self.channel_layer.group_send(
                    "trade_events", 
                    {"type": "trade_execution_event", "trade": trade}
                )
            await asyncio.sleep(1)

class RiskManager:
    """Independent Subscriber: Aggregates everything from the channel layer."""
    def __init__(self):
        self.channel_layer = get_channel_layer()
        self.channel_name = f"risk_manager_{random.randint(100, 999)}"
        self.instruments = {
            "EURUSD": {"mid": 1.0850, "spread": 0.0002},
            "GBPUSD": {"mid": 1.2650, "spread": 0.0003},
            "USDJPY": {"mid": 150.50, "spread": 0.02},
            "AUDUSD": {"mid": 0.6550, "spread": 0.0002},
            "USDCHF": {"mid": 0.8850, "spread": 0.0003},
        }
        self.trades = []
        self.book_exposure = {inst: 0.0 for inst in self.instruments}
        self.pnl_history = []
        self._lock = None

    def _get_lock(self):
        if self._lock is None: self._lock = asyncio.Lock()
        return self._lock

    async def run(self):
        # Listen to both markets and trades
        await self.channel_layer.group_add("market_data", self.channel_name)
        await self.channel_layer.group_add("trade_events", self.channel_name)
        
        # Start listening and dashboard broadcasting
        await asyncio.gather(self.listen_loop(), self.broadcast_loop())

    async def listen_loop(self):
        """DIRECT LISTENING: The Source of Truth hears everything."""
        while True:
            event = await self.channel_layer.receive(self.channel_name)
            async with self._get_lock():
                if event["type"] == "market_price_update":
                    inst = event["instrument"]
                    if inst in self.instruments:
                        self.instruments[inst].update(event["data"])
                
                elif event["type"] == "trade_execution_event":
                    trade = event["trade"]
                    self.trades.append(trade)
                    if len(self.trades) > 50: self.trades.pop(0)
                    if trade["side"] == "BUY":
                        self.book_exposure[trade["instrument"]] -= trade["amount"]
                    else:
                        self.book_exposure[trade["instrument"]] += trade["amount"]

    async def broadcast_loop(self):
        """Periodically sends the 'big picture' to the UI group."""
        while True:
            state = await self.get_state()
            await self.channel_layer.group_send(
                "risk_updates", {"type": "broadcast_metrics", "metrics": state}
            )
            await asyncio.sleep(1)

    async def get_state(self):
        async with self._get_lock():
            # (PnL Calculation Logic remains the same...)
            unrealized_pnl = 0
            instrument_pnl = {inst: 0.0 for inst in self.instruments}
            for trade in self.trades:
                inst = trade["instrument"]
                mid = self.instruments[inst].get("mid", trade["price"])
                pnl = (trade["price"] - mid if trade["side"] == "BUY" else mid - trade["price"]) * trade["amount"]
                unrealized_pnl += pnl
                instrument_pnl[inst] += pnl

            total_volume = sum(t["amount"] for t in self.trades)
            timestamp = datetime.now().isoformat()
            self.pnl_history.append({"time": timestamp, "pnl": unrealized_pnl})
            if len(self.pnl_history) > 100: self.pnl_history.pop(0)

            return {
                "timestamp": timestamp,
                "total_pnl": unrealized_pnl,
                "total_volume": total_volume,
                "client_yield_bps": (unrealized_pnl / total_volume * 10000) if total_volume > 0 else 0,
                "instrument_pnl": instrument_pnl,
                "book_exposure": self.book_exposure,
                "prices": self.instruments,
                "recent_trades": self.trades[-10:],
                "pnl_history": self.pnl_history
            }

risk_manager = RiskManager()
ticker = PriceTicker(risk_manager.instruments.copy())
simulator = TradeSimulator()

async def start_simulation():
    if not hasattr(start_simulation, "_started"):
        asyncio.create_task(ticker.run())
        asyncio.create_task(simulator.run())
        asyncio.create_task(risk_manager.run())
        start_simulation._started = True
