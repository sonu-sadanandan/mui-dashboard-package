import * as React from "react";
import { Box } from "@mui/material";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  Area,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export type ComposedChartWidgetProps = {
  id: string;
  name: string;
  description?: string;
  category?: string;

  data: Array<number | Record<string, any>>;
  xKey?: string;
  barKeys?: string[];
  lineKeys?: string[];
  areaKeys?: string[];
  scatterKeys?: string[]; // y-keys for scatter; x uses the chart's xKey

  // Keys that should render on the right Y axis (others use left).
  rightAxisKeys?: string[];

  // Layout / visuals
  height?: number; // default 260
  showGrid?: boolean; // default true
  showLegend?: boolean; // default false
  showTooltip?: boolean; // default true
  smoothLines?: boolean; // default true (monotone)
  showLineDots?: boolean; // default false
  stackedBars?: boolean; // default false
  barSize?: number; // default undefined (auto)
  roundedBars?: boolean; // default true
  areaOpacity?: number; // default 0.35

  // Colors palette (cycled across all series)
  colors?: string[];

  // Axis and tooltip formatters (must return string for ticks)
  xTickFormatter?: (x: any, index: number) => string;
  yLeftTickFormatter?: (y: number, index: number) => string;
  yRightTickFormatter?: (y: number, index: number) => string;
  valueFormatter?: (value: number, key: string) => string | number;
};

const DEFAULT_COLORS = [
  "#1976d2",
  "#ed6c02",
  "#2e7d32",
  "#9c27b0",
  "#d32f2f",
  "#00897b",
  "#5d4037",
];

// ---------- Helpers ----------
function inferXKey(obj: Record<string, any>): string {
  const cands = ["name", "x", "label", "time", "date"];
  for (const c of cands) if (c in obj) return c;
  for (const k of Object.keys(obj)) {
    if (typeof obj[k] !== "number") return k;
  }
  return "x";
}

function normalizeData(
  data: Array<number | Record<string, any>>,
  xKeyProp?: string
): { rows: Record<string, any>[]; xKey: string } {
  if (!Array.isArray(data) || data.length === 0) {
    return { rows: [], xKey: xKeyProp ?? "x" };
  }
  if (typeof data[0] === "number") {
    const rows = (data as number[]).map((v, i) => ({ idx: i, value: v }));
    return { rows, xKey: xKeyProp ?? "idx" };
  }
  const objs = data as Record<string, any>[];
  const xKey = xKeyProp ?? inferXKey(objs[0]);
  const rows = objs.map((o, i) =>
    o[xKey] !== undefined ? o : { [xKey]: i, ...o }
  );
  return { rows, xKey };
}

function inferAllNumericKeys(
  rows: Record<string, any>[],
  xKey: string
): string[] {
  const s = new Set<string>();
  for (const r of rows) {
    for (const [k, v] of Object.entries(r)) {
      if (k === xKey) continue;
      if (typeof v === "number" && Number.isFinite(v)) s.add(k);
    }
  }
  return Array.from(s);
}

function makeGradId(widgetId: string, seriesKey: string) {
  return `compGrad_${widgetId.replace(/\W/g, "_")}__${seriesKey.replace(/\W/g, "_")}`;
}

// ---------- Inner (hooks live here) ----------
const ComposedChartInner: React.FC<ComposedChartWidgetProps> = (props) => {
  const {
    data,
    xKey: xKeyProp,
    barKeys: barKeysProp,
    lineKeys: lineKeysProp,
    areaKeys: areaKeysProp,
    scatterKeys: scatterKeysProp,
    rightAxisKeys = [],

    id,
    name,

    height = 260,
    showGrid = true,
    showLegend = false,
    showTooltip = true,
    smoothLines = true,
    showLineDots = false,
    stackedBars = false,
    barSize,
    roundedBars = true,
    areaOpacity = 0.35,

    colors = DEFAULT_COLORS,

    xTickFormatter,
    yLeftTickFormatter,
    yRightTickFormatter,
    valueFormatter,
  } = props;

  const { rows, xKey } = React.useMemo(
    () => normalizeData(data, xKeyProp),
    [data, xKeyProp]
  );

  // Distribute keys if user didn't specify
  const { barKeys, lineKeys, areaKeys, scatterKeys } = React.useMemo(() => {
    const numeric = inferAllNumericKeys(rows, xKey);
    if (
      (barKeysProp && barKeysProp.length) ||
      (lineKeysProp && lineKeysProp.length) ||
      (areaKeysProp && areaKeysProp.length) ||
      (scatterKeysProp && scatterKeysProp.length)
    ) {
      return {
        barKeys: barKeysProp ?? [],
        lineKeys: lineKeysProp ?? [],
        areaKeys: areaKeysProp ?? [],
        scatterKeys: scatterKeysProp ?? [],
      };
    }
    // Simple default distribution: first -> bar, second -> line, third -> area, rest -> line
    const b: string[] = [];
    const l: string[] = [];
    const a: string[] = [];
    const s: string[] = [];
    numeric.forEach((k, i) => {
      if (i === 0) b.push(k);
      else if (i === 1) l.push(k);
      else if (i === 2) a.push(k);
      else l.push(k);
    });
    return { barKeys: b, lineKeys: l, areaKeys: a, scatterKeys: s };
  }, [rows, xKey, barKeysProp, lineKeysProp, areaKeysProp, scatterKeysProp]);

  // Assign colors deterministically
  const colorFor = React.useCallback(
    (seriesIndex: number) => colors[seriesIndex % colors.length],
    [colors]
  );

  // Build series descriptors (keep a stable order: bars -> lines -> areas -> scatters)
  type SeriesDesc = {
    key: string;
    type: "bar" | "line" | "area" | "scatter";
    color: string;
    idx: number;
  };
  const series: SeriesDesc[] = React.useMemo(() => {
    const out: SeriesDesc[] = [];
    let idx = 0;
    for (const k of barKeys)
      out.push({ key: k, type: "bar", color: colorFor(idx++), idx: idx - 1 });
    for (const k of lineKeys)
      out.push({ key: k, type: "line", color: colorFor(idx++), idx: idx - 1 });
    for (const k of areaKeys)
      out.push({ key: k, type: "area", color: colorFor(idx++), idx: idx - 1 });
    for (const k of scatterKeys)
      out.push({
        key: k,
        type: "scatter",
        color: colorFor(idx++),
        idx: idx - 1,
      });
    return out;
  }, [barKeys, lineKeys, areaKeys, scatterKeys, colorFor]);

  // Gradient defs for areas
  const areaGradients = React.useMemo(
    () =>
      areaKeys.map((k, i) => ({
        key: k,
        id: makeGradId(id, k),
        color: colorFor(barKeys.length + lineKeys.length + i),
      })),
    [areaKeys, id, colorFor, barKeys.length, lineKeys.length]
  );

  // Helpers for axis selection
  const isRight = (key: string) => rightAxisKeys.includes(key);

  return (
    <Box>
      <Box sx={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows}>
            {/* defs for area gradients */}
            <defs>
              {areaGradients.map(({ id, color }) => (
                <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={color}
                    stopOpacity={areaOpacity}
                  />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            {showGrid && <CartesianGrid strokeDasharray="3 3" />}

            <XAxis
              dataKey={xKey}
              tickFormatter={xTickFormatter}
              axisLine={false}
            />

            {/* Left Y axis */}
            <YAxis
              yAxisId="left"
              tickFormatter={yLeftTickFormatter}
              axisLine={false}
              tickLine={false}
            />
            {/* Right Y axis (only if needed) */}
            {rightAxisKeys.length > 0 && (
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={yRightTickFormatter}
                axisLine={false}
                tickLine={false}
              />
            )}

            {showTooltip && (
              <Tooltip
                formatter={(value: any, key: any) => {
                  const num = typeof value === "number" ? value : Number(value);
                  const out = valueFormatter
                    ? valueFormatter(num, String(key))
                    : num;
                  return [out, String(key)];
                }}
              />
            )}
            {showLegend && <Legend />}

            {/* Render series */}
            {series.map(({ key, type, color }) => {
              const yAxisId = isRight(key) ? "right" : "left";
              if (type === "bar") {
                return (
                  <Bar
                    key={`bar-${key}`}
                    dataKey={key}
                    yAxisId={yAxisId}
                    fill={color}
                    stackId={stackedBars ? "stack" : undefined}
                    barSize={barSize}
                    radius={roundedBars ? [6, 6, 0, 0] : 0}
                  />
                );
              }
              if (type === "line") {
                return (
                  <Line
                    key={`line-${key}`}
                    dataKey={key}
                    yAxisId={yAxisId}
                    type={smoothLines ? "monotone" : "linear"}
                    stroke={color}
                    strokeWidth={2}
                    dot={showLineDots}
                    activeDot={{ r: 4 }}
                  />
                );
              }
              if (type === "area") {
                const gradId = makeGradId(id, key);
                return (
                  <Area
                    key={`area-${key}`}
                    dataKey={key}
                    yAxisId={yAxisId}
                    type={smoothLines ? "monotone" : "linear"}
                    stroke={color}
                    fill={`url(#${gradId})`}
                    fillOpacity={1}
                    activeDot={{ r: 3 }}
                  />
                );
              }
              // scatter
              return (
                <Scatter
                  key={`scatter-${key}`}
                  dataKey={key}
                  yAxisId={yAxisId}
                  fill={color}
                  shape="circle"
                />
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </Box>

      <Box
        sx={{
          mt: 0.5,
          textAlign: "center",
          color: "text.secondary",
          typography: "caption",
          fontSize: "0.95rem",
        }}
      >
        {name}
      </Box>
    </Box>
  );
};

const ComposedChartWidget: React.FC<ComposedChartWidgetProps> & {
  __asDashboardWidget?: (p: ComposedChartWidgetProps) => {
    id: string;
    name: string;
    description?: string;
    category?: string;
    component: React.ReactNode;
  };
} = () => null;

ComposedChartWidget.__asDashboardWidget = (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  category: p.category ?? "General",
  component: <ComposedChartInner {...p} />,
});

export default ComposedChartWidget;
