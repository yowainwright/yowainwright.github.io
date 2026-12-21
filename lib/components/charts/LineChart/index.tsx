"use client";

import React from "react";
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Label,
} from "recharts";
import type { LineChartProps, Series } from "../types";
import { CHART_STYLES } from "../constants";

type IndexedSeries = {
  label: string;
  values: Map<string | number, number>;
};

type FormattedChartData = Record<string, string | number | undefined>;

const LINE_PATTERNS = [undefined, "8 4", "2 4", "8 3 2 3"];

export const LineChart = ({
  data,
  primaryLabel = "",
  secondaryLabel = "",
  height = "400px",
  yDomain,
  title,
}: LineChartProps) => {
  const formattedData = formatChartData(data);
  const lines = data.map(renderSeries);
  const { container, initialDimension, margin, axis, grid, tooltip } = CHART_STYLES;
  const containerStyle = Object.assign({}, container, { height });
  const xLabel = primaryLabel && <Label {...CHART_STYLES.xLabel} value={primaryLabel} />;
  const yLabel = secondaryLabel && <Label {...CHART_STYLES.yLabel} value={secondaryLabel} />;

  return (
    <div className="post__chart" style={containerStyle}>
      {title && <div className="chart-title">{title}</div>}
      <ResponsiveContainer width="100%" height="100%" initialDimension={initialDimension}>
        <RechartsLineChart data={formattedData} margin={margin}>
          <CartesianGrid {...grid} vertical={false} />
          <XAxis {...axis} dataKey="primary">
            {xLabel}
          </XAxis>
          <YAxis {...axis} domain={yDomain}>
            {yLabel}
          </YAxis>
          <Tooltip {...tooltip} />
          <Legend verticalAlign="bottom" iconType="plainline" iconSize={24} itemSorter={null} />
          {lines}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

function renderSeries({ label }: Series, index: number) {
  const strokeDasharray = LINE_PATTERNS[index % LINE_PATTERNS.length];
  return (
    <Line key={label} {...CHART_STYLES.line} dataKey={label} strokeDasharray={strokeDasharray} />
  );
}

const formatChartData = (data: Series[]) => {
  const keys = data.flatMap(getSeriesPrimaryKeys);
  const allPrimaryKeys = Array.from(new Set(keys));
  const indexedSeries = data.map(getIndexedSeries);
  const formatted = allPrimaryKeys.map((primary) => formatDataPoint(primary, indexedSeries));
  return formatted;
};

const getSeriesPrimaryKeys = (series: Series) => series.data.map((point) => point.primary);

const getIndexedSeries = ({ label, data }: Series): IndexedSeries => {
  const points = data.map((point) => [point.primary, point.secondary] as const);
  const values = new Map(points);
  const indexed = { label, values };
  return indexed;
};

const formatDataPoint = (primary: string | number, indexedSeries: IndexedSeries[]) =>
  indexedSeries.reduce<FormattedChartData>(
    (dataPoint, series) => addSeriesValue(dataPoint, primary, series),
    { primary },
  );

const addSeriesValue = (
  dataPoint: FormattedChartData,
  primary: string | number,
  series: IndexedSeries,
) => {
  const value = series.values.get(primary);
  const updated = Object.assign({}, dataPoint, { [series.label]: value });
  return updated;
};
