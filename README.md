# Risk Management MVP Dashboard

A real-time risk management dashboard for book management, featuring market data simulation, trade activity, and live risk metrics.

## Features

- **Real-time Market Data:** Mock pricing feed with random walk generation for EURUSD, GBPUSD, USDJPY, AUDUSD, and USDCHF.
- **Trade Simulation:** Mock clients executing trades against the book.
- **Live Risk Metrics:**
  - **PnL Curve:** Visualizes cumulative PnL over time.
  - **Monetization:** Tracks total PnL and volume.
  - **Client Yield:** Measures performance in basis points (bps).
  - **PnL Attribution:** Break down of PnL by instrument.
  - **Exposure Monitor:** Real-time tracking of book exposure per instrument.

## Tech Stack

- **Backend:** Python (Django, Channels, Daphne, NumPy, Pandas)
- **Frontend:** TypeScript (Next.js, Tailwind CSS, Recharts, Lucide-react)
- **Communication:** WebSockets for real-time data streaming.

## Setup Instructions

### Prerequisites

- Python 3.8+
- [uv](https://github.com/astral-sh/uv) (for Python dependency management)
- Node.js & npm

### Backend Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install uv package
   ```
   pip install uv
   ```
3. Install dependencies using `uv`:
   ```bash
   uv sync
   ```
4. Run migrations (SQLite):
   ```bash
   uv run python manage.py migrate
   ```
5. Start the server:
   ```bash
   uv run python manage.py runserver
   ```

### Frontend Setup

1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Architecture & Scalability

- **Simulation Engine:** Runs as a native `asyncio` task within the ASGI event loop, ensuring efficient non-blocking execution.
- **Throttling:** Data is broadcasted every 1 second to balance real-time responsiveness with frontend performance.
- **Concurrency:** Uses Django Channels (ASGI) to handle multiple WebSocket connections simultaneously leveraging Python's async capabilities.
- **Scalability:** The async in-memory simulation can handle 10x instruments/trades without significant overhead. For larger scales, a Redis channel layer and a separate worker process for simulation are recommended.
