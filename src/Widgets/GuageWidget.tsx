import * as React from "react";
import { Box } from "@mui/material";
import { Gauge } from "@mui/x-charts/Gauge";

export type GaugeWidgetProps = {
  id: string;
  name: string;
  description?: string;
  category?: string;

  // Gauge specifics
  data: number; // value to display
  color?: string; // optional arc color
};

/**
 * Headless adapter component: renders nothing by itself.
 * Dashboard detects `__asDashboardWidget` and uses the returned
 * `component` inside its own Widget chrome.
 */
const GaugeWidget: React.FC<GaugeWidgetProps> & {
  __asDashboardWidget?: (p: GaugeWidgetProps) => {
    id: string;
    name: string;
    description?: string;
    category?: string;
    component: React.ReactNode;
  };
} = () => null;

GaugeWidget.__asDashboardWidget = (props) => {
  const getColor = (value: number): string => {
    if (props.color) return props.color; // override if provided

    if (value < 60) return "green";
    if (value < 70) return "yellow";
    if (value < 85) return "orange";
    return "red";
  };
  const gaugeEl = (
    <Box sx={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <Gauge
        value={props.data}
        startAngle={-110}
        endAngle={110}
        width={260}
        height={160}
        sx={{
          "& .MuiGauge-valueArc": { fill: getColor(props.data) },
          // optionally tweak the reference arc or text too:
          "& .MuiGauge-referenceArc": { fill: "#eeeeeedd" },
          "& .MuiGauge-valueText": { fill: getColor(props.data) },
        }}
      />
    </Box>
  );

  return {
    id: props.id,
    name: props.name,
    description: props.description,
    category: props.category ?? "General",
    component: gaugeEl,
  };
};

export default GaugeWidget;
