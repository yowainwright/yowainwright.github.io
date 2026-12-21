"use client";

import React from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_ACCENT, CHART_STYLES } from "../../../charts/constants";
import { pastoralistCleanupMetrics, type PastoralistCleanupMetric } from "./constants";

export const PastoralistStudyCharts = () => (
  <div className="pastoralist-study-charts">
    <div className="chart-title">Unused overrides out of total overrides</div>
    <StudyChart />
  </div>
);

function StudyChart() {
  const margin = { top: 4, right: 54, bottom: 20, left: 4 };
  return (
    <div className="pastoralist-study-charts__chart">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={CHART_STYLES.initialDimension}
      >
        <RechartsBarChart data={pastoralistCleanupMetrics} layout="vertical" margin={margin}>
          <CartesianGrid
            xAxisId="overrides"
            yAxisId="unused"
            horizontal={false}
            {...CHART_STYLES.grid}
          />
          <StudyAxes />
          <StudyBars />
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

function StudyAxes() {
  const { axis } = CHART_STYLES;
  const label = {
    value: "Total overrides",
    position: "bottom",
    offset: 4,
  } as const;
  const overridesLabel = Object.assign({}, axis.tick, label);
  return (
    <>
      <XAxis
        {...axis}
        xAxisId="overrides"
        type="number"
        allowDecimals={false}
        height={40}
        label={overridesLabel}
      />
      <YAxis
        yAxisId="unused"
        type="category"
        dataKey="project"
        width="auto"
        interval={0}
        tick={axis.tick}
        tickLine={false}
        axisLine={false}
      />
      <YAxis yAxisId="overrides" type="category" dataKey="project" width={0} hide />
    </>
  );
}

function StudyBars() {
  return (
    <>
      <Bar
        className="study-overrides"
        dataKey="overrides"
        name="Total overrides"
        xAxisId="overrides"
        yAxisId="overrides"
        fill={CHART_ACCENT}
        fillOpacity={0.2}
        barSize={22}
        isAnimationActive={false}
      >
        <LabelList dataKey={formatCount} position="right" {...CHART_STYLES.axis.tick} />
      </Bar>
      <Bar
        className="study-unused"
        dataKey="unused"
        name="Unused overrides"
        xAxisId="overrides"
        yAxisId="unused"
        fill={CHART_ACCENT}
        barSize={12}
        minPointSize={2}
        isAnimationActive={false}
      />
    </>
  );
}

function formatCount({ unused, overrides }: PastoralistCleanupMetric) {
  const count = `${unused}\u00a0of\u00a0${overrides}`;
  return count;
}
