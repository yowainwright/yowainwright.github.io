export const CHART_ACCENT = "var(--color-link-nav)";

const color = "var(--color-text-primary)";
const fontSize = 12;
const container = { width: "100%", padding: "20px 0" };
const initialDimension = { width: 800, height: 360 };
const margin = { top: 18, right: 16, bottom: 0, left: 0 };
const grid = { strokeDasharray: "2 4", stroke: "var(--chart-grid)" };
const axisLine = { stroke: "var(--chart-axis)" };
const tick = { fill: color, fontSize };
const axis = { axisLine, tick, tickLine: axisLine, fontSize };
const offset = -10;
const angle = -90;
const xLabel = { fill: color, fontSize, offset, position: "insideBottom" } as const;
const yLabel = { fill: color, fontSize, angle, position: "insideLeft" } as const;
const label = { fill: color, fontSize, position: "top" } as const;
const dot = { fill: CHART_ACCENT, r: 2.25, stroke: "none" };
const activeDot = { fill: CHART_ACCENT, stroke: "var(--color-bg-primary)" };
const line = { type: "monotone", stroke: CHART_ACCENT, strokeWidth: 1.5, dot, activeDot } as const;
const bar = { fill: CHART_ACCENT, maxBarSize: 60, label };
const barCursor = { fill: "var(--chart-hover-fill)" };

const contentStyle = {
  backgroundColor: "var(--color-bg-primary)",
  borderRadius: "5px",
  color,
  border: "1px solid var(--chart-axis)",
  padding: "4px 8px",
  boxShadow: "none",
};
const itemStyle = { color, fontSize, lineHeight: 1.8, padding: 0, margin: 0 };
const labelStyle = { fontSize, lineHeight: 1.8, margin: 0 };
const tooltip = { contentStyle, itemStyle, labelStyle };

export const CHART_STYLES = {
  container,
  initialDimension,
  margin,
  grid,
  axis,
  xLabel,
  yLabel,
  line,
  bar,
  barCursor,
  tooltip,
};
