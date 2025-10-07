import * as React from "react";
import { Box } from "@mui/material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import LegendPills from "../components/LegendPills";

export type BarChartWidgetProps = {
  id: string;
  name: string;
  description?: string;
  category?: string;

  data: Array<Record<string, any>>;
  xKey?: string;
  yKeys?: string[]; // optional; auto-inferred if omitted

  height?: number; // default 260
  stacked?: boolean; // default false
  showGrid?: boolean; // default true
  showLegend?: boolean; // default true (interactive)
  showTooltip?: boolean; // default true

  colors?: string[]; // palette
  valueFormatter?: (value: number, key: string) => string | number;

  xTickFormatter?: (x: any, index: number) => string;
  yTickFormatter?: (y: number, index: number) => string;
};

const DEFAULT_BAR_COLORS = [
  "#1976d2",
  "#ed6c02",
  "#2e7d32",
  "#9c27b0",
  "#d32f2f",
  "#0288d1",
];

// ---------- Helpers ----------
function inferXKey(row: Record<string, any>): string {
  const candidates = ["name", "label", "x", "time", "date", "t"];
  for (const c of candidates) if (c in row) return c;
  for (const k of Object.keys(row)) if (typeof row[k] !== "number") return k;
  return Object.keys(row)[0] ?? "name";
}

function inferYKeys(rows: Record<string, any>[], xKey: string): string[] {
  if (!rows.length) return ["value"];
  const set = new Set<string>();
  for (const r of rows) {
    for (const [k, v] of Object.entries(r)) {
      if (k === xKey) continue;
      if (typeof v === "number" && Number.isFinite(v)) set.add(k);
    }
  }
  return Array.from(set);
}

// ---------- Inner component ----------
const BarChartInner: React.FC<BarChartWidgetProps> = (props) => {
  const {
    data,
    xKey: xKeyProp,
    yKeys: yKeysProp,
    name,

    height = 260,
    stacked = false,
    showGrid = true,
    showLegend = true,
    showTooltip = true,

    colors = DEFAULT_BAR_COLORS,
    valueFormatter,

    xTickFormatter,
    yTickFormatter,
  } = props;

  const xKey = React.useMemo(() => {
    if (xKeyProp) return xKeyProp;
    if (data.length > 0) return inferXKey(data[0]);
    return "name";
  }, [xKeyProp, data]);

  const yKeys = React.useMemo(() => {
    if (yKeysProp?.length) return yKeysProp;
    return inferYKeys(data, xKey);
  }, [yKeysProp, data, xKey]);

  const seriesStyles = React.useMemo(
    () =>
      yKeys.map((k, i) => ({
        key: k,
        color: colors[i % colors.length],
      })),
    [yKeys, colors]
  );

  // toggling state (all ON by default)
  const [activeKeys, setActiveKeys] = React.useState<Set<string>>(
    () => new Set(yKeys)
  );

  // sync when yKeys change
  React.useEffect(() => {
    setActiveKeys((prev) => {
      const next = new Set<string>();
      for (const k of yKeys) next.add(prev.has(k) ? k : k);
      return next;
    });
  }, [yKeys]);

  const toggleKey = (k: string) =>
    setActiveKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  // fixed legend items for color/order control
  const legendItems = React.useMemo(
    () =>
      seriesStyles.map((s) => ({
        value: s.key,
        color: s.color,
        type: "square" as const,
      })),
    [seriesStyles]
  );

  // Adapter to use LegendPills with Recharts Legend's `content` callback
  const renderLegend = (legendProps: any) => (
    <LegendPills
      payload={legendProps.payload as any[]}
      fallback={legendItems}
      activeKeys={activeKeys}
      onToggle={toggleKey}
    />
  );

  return (
    <Box>
      <Box sx={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" />}
            <XAxis
              dataKey={xKey}
              tickFormatter={xTickFormatter}
              tickMargin={8}
              axisLine={false}
            />
            <YAxis
              tickFormatter={yTickFormatter}
              width={40}
              axisLine={false}
              tickLine={false}
            />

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

            {showLegend && (
              <Legend
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ paddingTop: 8 }}
                content={renderLegend}
              />
            )}

            {seriesStyles.map(({ key, color }) => (
              <Bar
                key={key}
                dataKey={key}
                fill={color}
                stackId={stacked ? "stack" : undefined}
                hide={!activeKeys.has(key)}
              />
            ))}
          </BarChart>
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

// ---------- Adapter shell ----------
const BarChartWidget: React.FC<BarChartWidgetProps> & {
  __asDashboardWidget?: (p: BarChartWidgetProps) => {
    id: string;
    name: string;
    description?: string;
    category?: string;
    component: React.ReactNode;
  };
} = () => null;

BarChartWidget.__asDashboardWidget = (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  category: p.category ?? "General",
  component: <BarChartInner {...p} />,
});

export default BarChartWidget;
