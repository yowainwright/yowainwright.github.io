"use client";

import React from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Label,
} from "recharts";
import type { BarChartProps } from "../types";
import { CHART_STYLES } from "../constants";

export const BarChart = ({
  data,
  primaryLabel = "",
  secondaryLabel = "",
  height = "400px",
  title,
  yDomain,
}: BarChartProps) => {
  const chartData = data?.[0]?.data ?? [];
  const barName = secondaryLabel || data?.[0]?.label;
  const { container, initialDimension, margin, axis, grid, bar, barCursor, tooltip } = CHART_STYLES;
  const containerStyle = Object.assign({}, container, { height });
  const xLabel = primaryLabel && <Label {...CHART_STYLES.xLabel} value={primaryLabel} />;
  const yLabel = secondaryLabel && <Label {...CHART_STYLES.yLabel} value={secondaryLabel} />;

  return (
    <div className="post__chart" style={containerStyle}>
      {title && <div className="chart-title">{title}</div>}
      <ResponsiveContainer width="100%" height="100%" initialDimension={initialDimension}>
        <RechartsBarChart data={chartData} margin={margin}>
          <CartesianGrid {...grid} vertical={false} />
          <XAxis {...axis} dataKey="primary">
            {xLabel}
          </XAxis>
          <YAxis {...axis} domain={yDomain}>
            {yLabel}
          </YAxis>
          <Tooltip {...tooltip} cursor={barCursor} />
          <Bar {...bar} dataKey="secondary" name={barName} />
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
};
