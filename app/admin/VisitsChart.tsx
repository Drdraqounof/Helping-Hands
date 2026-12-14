"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useReducedMotion } from "./useReducedMotion";

export type DayPoint = { label: string; fullLabel: string; views: number; visitors: number };

const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

// 14-day page views bar chart (Recharts). Bars grow in; click a bar to see that
// day's page views and visitors. Screen readers get the list in page.tsx instead.
// Labels are formatted on the server so server and browser render the same text.
export default function VisitsChart({ data }: { data: DayPoint[] }) {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<number | null>(null);
  const toggle = (i: number) => setSelected((cur) => (cur === i ? null : i));
  const day = selected === null ? null : data[selected];

  return (
    <div>
      <div aria-hidden>
        <ResponsiveContainer width="100%" height={220} initialDimension={{ width: 600, height: 220 }}>
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -16 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="rgba(0,0,0,0.08)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={{ stroke: "rgba(0,0,0,0.2)" }}
              tick={{ fontSize: 12, fill: "rgba(0,0,0,0.6)" }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "rgba(0,0,0,0.6)" }}
              width={48}
            />
            <Tooltip
              cursor={{ fill: "rgba(0,0,0,0.05)" }}
              formatter={(value) => [Number(value).toLocaleString("en-US"), "Page views"]}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel ?? ""}
              contentStyle={{ borderRadius: 8, border: "1px solid rgba(0,0,0,0.1)", fontSize: 14 }}
              labelStyle={{ fontWeight: 600, color: "#111" }}
              itemStyle={{ color: "#111" }}
              separator=": "
            />
            <Bar
              dataKey="views"
              fill="var(--brand-red)"
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
              isAnimationActive={!reduceMotion}
              animationDuration={800}
              animationEasing="ease-out"
              onClick={(_, i) => toggle(i)}
              style={{ cursor: "pointer" }}
            >
              {data.map((d, i) => (
                <Cell
                  key={d.fullLabel}
                  fillOpacity={selected === null || selected === i ? 1 : 0.3}
                  style={{ transition: "fill-opacity 200ms" }}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 min-h-7 text-base" aria-live="polite">
        {day ? (
          <>
            <span className="font-semibold">{day.fullLabel}:</span> {plural(day.views, "page view")} ·{" "}
            {plural(day.visitors, "visitor")}{" "}
            <button type="button" onClick={() => setSelected(null)} className="ml-2 text-sm text-black/60 underline hover:text-brand-red">
              Clear
            </button>
          </>
        ) : (
          <span className="text-black/60">Click a bar to see that day&apos;s numbers.</span>
        )}
      </p>
    </div>
  );
}
