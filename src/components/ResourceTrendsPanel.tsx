import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';
import { ResourceHistoryPoint } from '../types/game';

interface ResourceTrendsPanelProps {
  history: ResourceHistoryPoint[];
}

type SeriesKey =
  | 'all'
  | 'celestialEssence'
  | 'aetherCrystals'
  | 'runicStone'
  | 'aetherWood'
  | 'pyriteOre';

const SERIES_META: {
  key: Exclude<SeriesKey, 'all'>;
  label: string;
  color: string;
}[] = [
  { key: 'celestialEssence', label: 'Essence', color: '#38bdf8' },
  { key: 'aetherCrystals', label: 'Crystals', color: '#60a5fa' },
  { key: 'runicStone', label: 'Stone', color: '#94a3b8' },
  { key: 'aetherWood', label: 'Wood', color: '#10b981' },
  { key: 'pyriteOre', label: 'Pyrite', color: '#f97316' },
];

const CHART_MARGIN = { top: 4, right: 4, left: -24, bottom: 0 };
const AXIS_TICK = { fill: '#64748b', fontSize: 9 };
const AXIS_LINE = { stroke: '#1e293b' };
const TOOLTIP_CONTENT_STYLE: React.CSSProperties = {
  backgroundColor: '#0f172a',
  borderColor: '#334155',
  borderRadius: '0.5rem',
  fontSize: '11px',
  color: '#e2e8f0',
  padding: '6px 10px',
};
const TOOLTIP_LABEL_STYLE: React.CSSProperties = {
  color: '#94a3b8',
  marginBottom: '2px',
};
const Y_DOMAIN: ['auto', 'auto'] = ['auto', 'auto'];

export const ResourceTrendsPanel: React.FC<ResourceTrendsPanelProps> = React.memo(({
  history,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedSeries, setSelectedSeries] = useState<SeriesKey>('all');

  const first = history[0];
  const latest = history[history.length - 1];

  const netChange = (() => {
    if (!first || !latest) return 0;
    if (selectedSeries === 'all') {
      return Math.round(latest.total - first.total);
    }
    return Math.round(latest[selectedSeries] - first[selectedSeries]);
  })();

  const activeMeta =
    selectedSeries === 'all'
      ? null
      : SERIES_META.find((s) => s.key === selectedSeries) || SERIES_META[0];

  return (
    <div className="bg-slate-900/92 border border-slate-700/80 rounded-xl shadow-lg w-[330px] overflow-hidden pointer-events-auto">
      {/* Header Bar */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-800/70 transition"
      >
        <div className="flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold text-white tracking-wide">
            Resource Trends
          </span>
          <span className="text-[10px] text-slate-400 font-mono-num">
            10m Window
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] font-mono-num font-semibold ${
              netChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {netChange >= 0 ? `+${netChange}` : netChange}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          )}
        </div>
      </button>

      {/* Expanded Chart Content */}
      {isExpanded && (
        <div className="px-3 pb-3 pt-1 border-t border-slate-800/90 flex flex-col gap-2">
          {/* Series Filter Chips */}
          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => setSelectedSeries('all')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold transition border ${
                selectedSeries === 'all'
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-800/70 border-slate-700/70 text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            {SERIES_META.map((item) => (
              <button
                key={item.key}
                onClick={() => setSelectedSeries(item.key)}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition border flex items-center gap-1 ${
                  selectedSeries === item.key
                    ? 'bg-slate-800 border-slate-500 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Recharts Area Chart */}
          <div className="w-full h-[128px] bg-slate-950/70 rounded-lg border border-slate-800/80 pt-2 pr-2">
            <ResponsiveContainer width="100%" height={120} minWidth={0}>
              <AreaChart
                data={history}
                margin={CHART_MARGIN}
              >
                <defs>
                  {SERIES_META.map((s) => (
                    <linearGradient
                      key={s.key}
                      id={`grad_${s.key}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor={s.color} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#1e293b"
                  vertical={false}
                />
                <XAxis
                  dataKey="timeLabel"
                  tick={AXIS_TICK}
                  axisLine={AXIS_LINE}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  domain={Y_DOMAIN}
                />
                <Tooltip
                  contentStyle={TOOLTIP_CONTENT_STYLE}
                  labelStyle={TOOLTIP_LABEL_STYLE}
                  formatter={(value, name) => [
                    Math.floor(Number(value ?? 0)),
                    String(name ?? ''),
                  ]}
                />

                {selectedSeries === 'all' ? (
                  SERIES_META.map((s) => (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={1.75}
                      fill={`url(#grad_${s.key})`}
                      isAnimationActive={false}
                    />
                  ))
                ) : (
                  <Area
                    type="monotone"
                    dataKey={selectedSeries}
                    name={activeMeta?.label || selectedSeries}
                    stroke={activeMeta?.color || '#38bdf8'}
                    strokeWidth={2}
                    fill={`url(#grad_${selectedSeries})`}
                    isAnimationActive={false}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
});
