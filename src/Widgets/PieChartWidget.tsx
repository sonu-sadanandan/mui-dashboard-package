import * as React from "react";
import { Box } from "@mui/material";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import LegendPills from "../components/LegendPills";

export type PieDatum = { name: string; value: number };

export type PieChartWidgetProps = {
  id: string;
  name: string;
  description?: string;
  category?: string;

  // Data
  data: PieDatum[];
  nameKey?: keyof PieDatum; // default: "name"
  valueKey?: keyof PieDatum; // default: "value"

  // Visuals
  height?: number; // default 260
  innerRadius?: number | string; // default "55%"
  outerRadius?: number | string; // default "80%"
  startAngle?: number; // default 90
  endAngle?: number; // default -270 (clockwise donut)
  showLegend?: boolean; // default true (interactive)
  showTooltip?: boolean; // default true
  showLabels?: boolean; // default false

  // Styling
  colors?: string[]; // palette
  valueFormatter?: (
    value: number,
    name: string,
    percent: number
  ) => string | number;
  labelFormatter?: (name: string, value: number, percent: number) => string;
};

const DEFAULT_COLORS = [
  "#1976d2",
  "#ed6c02",
  "#2e7d32",
  "#9c27b0",
  "#d32f2f",
  "#0288d1",
];

// ---------- Inner component ----------
const PieChartInner: React.FC<PieChartWidgetProps> = (props) => {
  const {
    data,
    name,

    nameKey = "name",
    valueKey = "value",

    height = 260,
    innerRadius = "55%",
    outerRadius = "80%",
    startAngle = 90,
    endAngle = -270,

    showLegend = true,
    showTooltip = true,
    showLabels = false,

    colors = DEFAULT_COLORS,
    valueFormatter,
    labelFormatter,
  } = props;

  // Build stable color map by slice name
  const colorByName = React.useMemo(() => {
    const map = new Map<string, string>();
    data.forEach((d, i) =>
      map.set(String(d[nameKey]), colors[i % colors.length])
    );
    return map;
  }, [data, nameKey, colors]);

  // Interactive legend: toggling slices on/off by name
  const [activeKeys, setActiveKeys] = React.useState<Set<string>>(
    () => new Set(data.map((d) => String(d[nameKey])))
  );

  // keep active set in sync if data changes
  React.useEffect(() => {
    const names = new Set(data.map((d) => String(d[nameKey])));
    setActiveKeys((prev) => {
      const next = new Set<string>();
      for (const n of names) next.add(prev.has(n) ? n : n);
      return next;
    });
  }, [data, nameKey]);

  const toggleKey = (k: string) =>
    setActiveKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  // Only render active slices; keep color mapping stable
  const filtered = React.useMemo(
    () => data.filter((d) => activeKeys.has(String(d[nameKey]))),
    [data, activeKeys, nameKey]
  );

  // Legend payload in fixed order using original data
  const legendItems = React.useMemo(
    () =>
      data.map((d) => ({
        value: String(d[nameKey]),
        color: colorByName.get(String(d[nameKey]))!,
        type: "square" as const,
      })),
    [data, nameKey, colorByName]
  );

  const renderLegend = (legendProps: any) => (
    <LegendPills
      payload={legendProps.payload as any[]}
      fallback={legendItems}
      activeKeys={activeKeys}
      onToggle={toggleKey}
    />
  );

  // Tooltip + label helpers
  const formatTooltip = (v: any, _n: any, _item: any, idx: number) => {
    const nameStr = String(filtered[idx]?.[nameKey] ?? "");
    const val = typeof v === "number" ? v : Number(v);
    // compute percent relative to active total
    const total =
      filtered.reduce((s, d) => s + Number(d[valueKey] as number), 0) || 1;
    const pct = val / total;
    const out = valueFormatter ? valueFormatter(val, nameStr, pct) : val;
    return [out, nameStr];
  };

  const labelFn = (p: any) => {
    const val = Number(p.value);
    const nameStr = String(p.name);
    const pct = p.percent ?? 0;
    if (labelFormatter) return labelFormatter(nameStr, val, pct);
    // Default: "Name (12%)"
    return `${nameStr} (${Math.round(pct * 100)}%)`;
  };

  return (
    <Box>
      <Box sx={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={filtered}
              dataKey={String(valueKey)}
              nameKey={String(nameKey)}
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              startAngle={startAngle}
              endAngle={endAngle}
              isAnimationActive
              label={showLabels ? labelFn : undefined}
              // ensure consistent order
              paddingAngle={1}
            >
              {filtered.map((entry) => {
                const n = String(entry[nameKey]);
                const c = colorByName.get(n) ?? DEFAULT_COLORS[0];
                return <Cell key={`cell-${n}`} fill={c} />;
              })}
            </Pie>

            {showTooltip && (
              <Tooltip
                formatter={(v: any, _name: any, item: any) =>
                  formatTooltip(v, _name, item, item?.index ?? 0)
                }
              />
            )}

            {showLegend && (
              <Legend
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ paddingTop: 8 }}
                content={(legendProps: any) =>
                  renderLegend({ ...legendProps, payload: legendItems })
                }
              />
            )}
          </PieChart>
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
const PieChartWidget: React.FC<PieChartWidgetProps> & {
  __asDashboardWidget?: (p: PieChartWidgetProps) => {
    id: string;
    name: string;
    description?: string;
    category?: string;
    component: React.ReactNode;
  };
} = () => null;

PieChartWidget.__asDashboardWidget = (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  category: p.category ?? "General",
  component: <PieChartInner {...p} />,
});

export default PieChartWidget;
