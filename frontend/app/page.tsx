"use client";

import React, { useState, useEffect, useMemo } from "react";
import useWebSocket from "react-use-websocket";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  BarChart3,
  RefreshCcw,
} from "lucide-react";

const WS_URL = "ws://localhost:8000/ws/risk/";

export default function Dashboard() {
  const [metrics, setMetrics] = useState<any>(null);
  const { lastJsonMessage, readyState } = useWebSocket(WS_URL, {
    shouldReconnect: (closeEvent) => true,
    reconnectInterval: 3000,
  });

  useEffect(() => {
    if (lastJsonMessage) {
      setMetrics(lastJsonMessage);
    }
  }, [lastJsonMessage]);

  const pnlHistoryData = useMemo(() => {
    if (!metrics?.pnl_history) return [];
    return metrics.pnl_history.map((h: any) => ({
      time: new Date(h.time).toLocaleTimeString(),
      pnl: Math.round(h.pnl),
    }));
  }, [metrics?.pnl_history]);

  const attributionData = useMemo(() => {
    if (!metrics?.instrument_pnl) return [];
    return Object.entries(metrics.instrument_pnl).map(([name, value]: any) => ({
      name,
      pnl: Math.round(value),
    }));
  }, [metrics?.instrument_pnl]);

  if (!metrics) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-4">
          <RefreshCcw className="w-10 h-10 animate-spin text-blue-500" />
          <p className="text-xl font-semibold">Loading</p>
        </div>
      </div>
    );
  }

  const isPositive = metrics.total_pnl >= 0;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      {/* Header */}
      <header className="flex justify-between items-center mb-8 bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-lg">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Risk Management Dashboard
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`w-3 h-3 rounded-full ${readyState === 1 ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
            ></span>
            <span className="text-sm text-slate-400 font-medium">
              {readyState === 1 ? "Live Stream Active" : "Disconnected"}
            </span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-400">Last Update</p>
          <p className="font-mono text-blue-400">
            {new Date(metrics.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </header>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Total PnL"
          value={`$${metrics.total_pnl.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
          icon={
            <DollarSign
              className={isPositive ? "text-green-500" : "text-red-500"}
            />
          }
          trend={isPositive ? "positive" : "negative"}
          subText="Current book valuation"
        />
        <MetricCard
          title="Total Volume"
          value={metrics.total_volume.toLocaleString()}
          icon={<Activity className="text-blue-500" />}
          subText="Cumulative traded amount"
        />
        <MetricCard
          title="Client Yield"
          value={`${metrics.client_yield_bps.toFixed(2)} bps`}
          icon={<TrendingUp className="text-purple-500" />}
          subText="PnL / Volume ratio"
        />
        <MetricCard
          title="Active Exposure"
          value={(Object.values(metrics.book_exposure) as number[])
            .reduce((a: number, b: number) => Math.abs(a) + Math.abs(b), 0)
            .toLocaleString()}
          icon={<BarChart3 className="text-orange-500" />}
          subText="Gross absolute exposure"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* PnL Curve Chart */}
        <div className="lg:col-span-2 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold">PnL Curve</h2>
            <div className="text-sm text-slate-400 bg-slate-800 px-3 py-1 rounded-full">
              Last 100 Ticks
            </div>
          </div>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pnlHistoryData}>
                <defs>
                  <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isPositive ? "#10b981" : "#ef4444"}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={isPositive ? "#10b981" : "#ef4444"}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  vertical={false}
                />
                <XAxis
                  dataKey="time"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "none",
                    borderRadius: "8px",
                    color: "#f1f5f9",
                  }}
                  itemStyle={{ color: "#38bdf8" }}
                />
                <Area
                  type="monotone"
                  dataKey="pnl"
                  stroke={isPositive ? "#10b981" : "#ef4444"}
                  fillOpacity={1}
                  fill="url(#colorPnl)"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* PnL Attribution */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <h2 className="text-lg font-bold mb-6">PnL Attribution</h2>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attributionData} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                  horizontal={false}
                />
                <XAxis type="number" stroke="#94a3b8" fontSize={10} hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#94a3b8"
                  fontSize={12}
                  width={80}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#334155", opacity: 0.4 }}
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "none",
                    borderRadius: "8px",
                  }}
                />
                <Bar
                  dataKey="pnl"
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                >
                  {attributionData.map((entry: any, index: number) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.pnl >= 0 ? "#10b981" : "#ef4444"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real-time Prices & Exposure Table */}
        <div className="lg:col-span-3 bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-800">
            <h2 className="text-lg font-bold">Instrument Monitor</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-400 text-sm bg-slate-950/50">
                  <th className="p-4 font-medium">Instrument</th>
                  <th className="p-4 font-medium">Bid</th>
                  <th className="p-4 font-medium">Ask</th>
                  <th className="p-4 font-medium">Mid</th>
                  <th className="p-4 font-medium">Exposure</th>
                  <th className="p-4 font-medium">Instrument PnL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {Object.entries(metrics.prices).map(([inst, price]: any) => (
                  <tr
                    key={inst}
                    className="hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="p-4 font-bold">{inst}</td>
                    <td className="p-4 font-mono text-red-400">
                      {(price.bid ?? 0).toFixed(inst.includes("JPY") ? 2 : 4)}
                    </td>
                    <td className="p-4 font-mono text-green-400">
                      {(price.ask ?? 0).toFixed(inst.includes("JPY") ? 2 : 4)}
                    </td>
                    <td className="p-4 font-mono">
                      {(price.mid ?? 0).toFixed(inst.includes("JPY") ? 2 : 4)}
                    </td>
                    <td
                      className={`p-4 font-mono ${metrics.book_exposure[inst] >= 0 ? "text-blue-400" : "text-orange-400"}`}
                    >
                      {metrics.book_exposure[inst].toLocaleString()}
                    </td>
                    <td
                      className={`p-4 font-mono font-bold ${metrics.instrument_pnl[inst] >= 0 ? "text-green-500" : "text-red-500"}`}
                    >
                      $
                      {Math.round(
                        metrics.instrument_pnl[inst],
                      ).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Trades Sidebar-like section at bottom */}
      <div className="mt-8 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <h2 className="text-lg font-bold mb-4">Live Trade Activity</h2>
        <div className="flex flex-col gap-2">
          {metrics.recent_trades.map((trade: any) => (
            <div
              key={trade.id}
              className="flex items-center justify-between p-3 bg-slate-950/50 rounded-lg border border-slate-800/50"
            >
              <div className="flex items-center gap-4">
                <span
                  className={`text-xs font-bold px-2 py-1 rounded ${trade.side === "BUY" ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"}`}
                >
                  {trade.side}
                </span>
                <span className="font-bold">{trade.instrument}</span>
                <span className="text-slate-400 text-sm">{trade.client}</span>
              </div>
              <div className="flex items-center gap-6">
                <span className="font-mono text-slate-300">
                  {trade.amount.toLocaleString()} @{" "}
                  {(trade.price ?? 0).toFixed(
                    trade.instrument.includes("JPY") ? 2 : 4,
                  )}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(trade.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
          {metrics.recent_trades.length === 0 && (
            <p className="text-slate-500 text-center py-4">
              Waiting for trading activity...
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

function MetricCard({ title, value, icon, trend, subText }: any) {
  return (
    <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-lg flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
          {icon}
        </div>
        {trend && (
          <span
            className={`text-xs font-bold px-2 py-1 rounded-full ${trend === "positive" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}`}
          >
            {trend === "positive" ? "+UP" : "-DOWN"}
          </span>
        )}
      </div>
      <div className="mt-4">
        <p className="text-sm text-slate-400 font-medium">{title}</p>
        <p className="text-2xl font-bold mt-1 tracking-tight">{value}</p>
        <p className="text-xs text-slate-500 mt-1">{subText}</p>
      </div>
    </div>
  );
}
