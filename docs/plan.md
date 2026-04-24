# MVP Risk Management Dashboard Implementation Plan

## Objective
Build an MVP risk management dashboard that visualizes real-time market data, trading activity, and book metrics (PnL, Exposure, Yield).

## Key Files & Context
- `backend/`: Django project with DRF.
- `frontend/`: Next.js application.
- `backend/simulator/`: New app for simulation logic.
- `backend/config/`: Configuration for Channels/WebSockets.

## Implementation Steps

### Phase 1: Backend Infrastructure
1.  **Update Dependencies:** Add `channels`, `daphne`, `numpy`, `pandas`, `django-cors-headers` to `backend/pyproject.toml`.
2.  **Configure Channels:**
    - Update `settings.py` to include `daphne` and `channels`.
    - Setup `asgi.py` to route WebSocket connections.
    - Configure `CHANNEL_LAYERS` (using In-Memory for MVP).
3.  **Create Simulator App:**
    - Define models (optional, can keep state in-memory for MVP performance).
    - Implement `PriceGenerator`: Random walk for instruments (EUR/USD, GBP/USD, etc.).
    - Implement `TradeSimulator`: Random trades from mock clients.
    - Implement `RiskEngine`: Calculates PnL, Exposure, Yield.
4.  **WebSocket Consumer:**
    - Create `DashboardConsumer` to broadcast simulation state.
    - Implement a background task (using `Asyncio` or a Thread) to run the simulation loop.

### Phase 2: Frontend Dashboard
1.  **Update Dependencies:** Add `recharts`, `lucide-react`, `react-use-websocket`, `clsx`, `tailwind-merge`.
2.  **Dashboard Layout:**
    - Header with connection status.
    - Top Metrics Cards (Total PnL, Total Volume, Client Yield).
    - Main Content:
        - PnL Curve (Area Chart).
        - Instrument Prices & Exposure (Table).
        - PnL Attribution (Bar Chart).
3.  **Real-time Integration:**
    - Hook up `react-use-websocket` to the backend ASGI server.
    - Efficiently update state to avoid unnecessary re-renders.

### Phase 3: Documentation & Polish
1.  **README:** Detailed instructions for `uv sync` and starting both servers.
2.  **Simulation Tuning:** Adjust frequencies to ensure smooth but active updates.

## Verification & Testing
- **Backend:** Run `python manage.py runserver` and verify WebSocket connection.
- **Frontend:** Verify charts update as data arrives.
- **Performance:** Monitor CPU/Memory usage under 10x scale (more instruments/trades).
