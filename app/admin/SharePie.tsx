"use client";

import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, type PieSectorShapeProps } from "recharts";
import { useReducedMotion } from "./useReducedMotion";

type Row = { label: string; count: number };

// Fixed order, checked for colorblind separation. The 7th+ rows fold into "Other".
const COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];
const OTHER = "#9a9a9a";
const POP_OUT = 8; // px a selected slice grows by
const HOVER_OUT = 4;

// Pie chart (Recharts) with a list that gives each slice's name, count and share,
// so no slice depends on color alone. The pie sweeps in; click a slice or its
// row in the list to pull it out and see its numbers. Click again to clear.
export default function SharePie({ rows, unit }: { rows: Row[]; unit: string }) {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const toggle = (label: string) => setSelected((cur) => (cur === label ? null : label));

  const top = rows.slice(0, COLORS.length);
  const rest = rows.slice(COLORS.length).reduce((sum, r) => sum + r.count, 0);
  const slices = [
    ...top.map((r, i) => ({ ...r, color: COLORS[i] })),
    ...(rest ? [{ label: "Other", count: rest, color: OTHER }] : []),
  ];
  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;
  const current = slices.find((s) => s.label === selected);

  const renderSlice = (props: PieSectorShapeProps) => {
    const isSelected = slices[props.index]?.label === selected;
    const grow = isSelected ? POP_OUT : props.isActive ? HOVER_OUT : 0;
    return (
      <Sector
        cx={props.cx}
        cy={props.cy}
        innerRadius={props.innerRadius}
        outerRadius={(props.outerRadius ?? 0) + grow}
        startAngle={props.startAngle}
        endAngle={props.endAngle}
        fill={props.fill}
        fillOpacity={selected === null || isSelected ? 1 : 0.35}
        stroke="#fff"
        strokeWidth={slices.length > 1 ? 2 : 0}
        style={{ cursor: "pointer", transition: "fill-opacity 200ms" }}
      />
    );
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="h-48 w-48 shrink-0" aria-hidden>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 192, height: 192 }}>
          <PieChart>
            <Pie
              data={slices}
              dataKey="count"
              nameKey="label"
              outerRadius="88%"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={!reduceMotion}
              animationBegin={0}
              animationDuration={900}
              animationEasing="ease-out"
              shape={renderSlice}
              onClick={(_, index) => toggle(slices[index].label)}
              rootTabIndex={-1}
            >
              {slices.map((s) => (
                <Cell key={s.label} fill={s.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${Number(value).toLocaleString("en-US")} (${pct(Number(value))})`, name]}
              contentStyle={{ borderRadius: 8, border: "1px solid rgba(0,0,0,0.1)", fontSize: 14 }}
              itemStyle={{ color: "#111" }}
              separator=": "
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <p className="min-h-7 w-full text-center text-base" aria-live="polite">
        {current ? (
          <>
            <span className="font-semibold">{current.label}:</span> {current.count.toLocaleString("en-US")} {unit}
            {current.count === 1 ? "" : "s"} ({pct(current.count)})
          </>
        ) : (
          <span className="text-black/60">Click a slice to see its numbers.</span>
        )}
      </p>

      <ul className="w-full min-w-0 space-y-1">
        {slices.map((s) => {
          const isSelected = s.label === selected;
          return (
            <li key={s.label}>
              <button
                type="button"
                onClick={() => toggle(s.label)}
                aria-pressed={isSelected}
                className={`flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-base transition-colors hover:bg-black/5 ${
                  isSelected ? "bg-black/5 font-semibold" : ""
                }`}
              >
                <span aria-hidden className="h-3 w-3 shrink-0 rounded-sm" style={{ background: s.color }} />
                <span className="min-w-0 flex-1 truncate">{s.label}</span>
                <span className="whitespace-nowrap tabular-nums text-black/70">
                  {s.count.toLocaleString("en-US")} · {pct(s.count)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
