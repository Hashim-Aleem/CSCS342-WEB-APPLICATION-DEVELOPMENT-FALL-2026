import React, { useMemo, useRef, useState } from "react";

export const CHART_COLORS = ["#8b5042", "#c99a6e", "#3f5f6f", "#7c9a7e", "#b9796b", "#8a7fa8", "#d6b98c", "#5e4b40"];

const compactUnits = [
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"]
];

export function compactNumber(value = 0, digits = 1) {
  const number = Number(value || 0);
  const absolute = Math.abs(number);
  for (const [size, suffix] of compactUnits) {
    if (absolute >= size) return `${(number / size).toFixed(absolute / size >= 100 ? 0 : digits).replace(/\.0$/, "")}${suffix}`;
  }
  return number.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export function compactMoney(value = 0) {
  return `PKR ${compactNumber(value)}`;
}

export function fullMoney(value = 0) {
  return `PKR ${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function fullNumber(value = 0) {
  return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function niceMax(value) {
  if (value <= 0) return 1;
  const exponent = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
}

export function Sparkline({ values = [], color = CHART_COLORS[0] }) {
  if (values.length < 2) return <svg className="ax-sparkline" viewBox="0 0 100 32" aria-hidden="true" />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const points = values.map((value, index) => [index / (values.length - 1) * 100, 28 - ((value - min) / range) * 24]);
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  return (
    <svg className="ax-sparkline" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L100,32 L0,32 Z`} fill={color} opacity="0.1" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function TrendChart({ data = [], series, height = 280 }) {
  const wrapperRef = useRef(null);
  const [hover, setHover] = useState(null);
  const width = 760;
  const padding = { top: 18, right: 16, bottom: 34, left: 64 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const values = data.map((item) => Number(item[series.key] || 0));
  const max = niceMax(Math.max(...values, 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((step) => step * max);

  const points = useMemo(() => values.map((value, index) => {
    const x = padding.left + (values.length === 1 ? innerWidth / 2 : (index / (values.length - 1)) * innerWidth);
    const y = padding.top + innerHeight - (value / max) * innerHeight;
    return [x, y];
  }), [values.join(","), max]);

  if (!data.length) return <div className="ax-empty">No sales in this period.</div>;

  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${points[points.length - 1][0].toFixed(1)},${padding.top + innerHeight} L${points[0][0].toFixed(1)},${padding.top + innerHeight} Z`;
  const labelEvery = Math.max(1, Math.ceil(data.length / 12));

  function handleMove(event) {
    const bounds = wrapperRef.current.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * width;
    let nearest = 0;
    points.forEach(([pointX], index) => {
      if (Math.abs(pointX - x) < Math.abs(points[nearest][0] - x)) nearest = index;
    });
    setHover(nearest);
  }

  const active = hover !== null ? data[hover] : null;
  const activePoint = hover !== null ? points[hover] : null;

  return (
    <div className="ax-trend" ref={wrapperRef} onMouseMove={handleMove} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${series.label} trend`}>
        <defs>
          <linearGradient id={`ax-fill-${series.key}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={series.color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={series.color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => {
          const y = padding.top + innerHeight - (tick / max) * innerHeight;
          return (
            <g key={tick}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="ax-gridline" />
              <text x={padding.left - 10} y={y + 4} textAnchor="end" className="ax-axis">{series.axis(tick)}</text>
            </g>
          );
        })}
        {data.map((item, index) => (index % labelEvery === 0 || index === data.length - 1) && (
          <text key={item.date} x={points[index][0]} y={height - 10} textAnchor="middle" className="ax-axis">{item.label}</text>
        ))}
        <path d={area} fill={`url(#ax-fill-${series.key})`} />
        <path d={line} fill="none" stroke={series.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {activePoint && (
          <g>
            <line x1={activePoint[0]} x2={activePoint[0]} y1={padding.top} y2={padding.top + innerHeight} className="ax-crosshair" />
            <circle cx={activePoint[0]} cy={activePoint[1]} r="5" fill="#fff" stroke={series.color} strokeWidth="2.5" />
          </g>
        )}
      </svg>
      {active && (
        <div
          className="ax-tooltip"
          style={{ left: `${(activePoint[0] / width) * 100}%`, top: `${(activePoint[1] / height) * 100}%` }}
        >
          <span>{active.label}</span>
          <strong>{series.format(active[series.key])}</strong>
          <small>{fullNumber(active.transactions)} transactions · {fullNumber(active.units)} units</small>
        </div>
      )}
    </div>
  );
}

export function ForecastChart({ data = [], height = 280 }) {
  const wrapperRef = useRef(null);
  const [hover, setHover] = useState(null);
  const width = 760;
  const padding = { top: 18, right: 16, bottom: 34, left: 64 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  if (!data.length) return <div className="ax-empty">No forecast data yet.</div>;
  const values = data.flatMap((item) => [item.actual_revenue, item.predicted_revenue, item.lower_revenue, item.upper_revenue]).filter((value) => value !== null && value !== undefined).map(Number);
  const max = niceMax(Math.max(...values, 0));
  const points = data.map((item, index) => ({
    x: padding.left + (data.length === 1 ? innerWidth / 2 : (index / (data.length - 1)) * innerWidth),
    actual: item.actual_revenue == null ? null : padding.top + innerHeight - (Number(item.actual_revenue) / max) * innerHeight,
    predicted: item.predicted_revenue == null ? null : padding.top + innerHeight - (Number(item.predicted_revenue) / max) * innerHeight,
    lower: item.lower_revenue == null ? null : padding.top + innerHeight - (Number(item.lower_revenue) / max) * innerHeight,
    upper: item.upper_revenue == null ? null : padding.top + innerHeight - (Number(item.upper_revenue) / max) * innerHeight,
  }));
  const pathFor = (key) => points.filter((point) => point[key] !== null).map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)},${point[key].toFixed(1)}`).join(" ");
  const actualLine = pathFor("actual");
  const forecastLine = pathFor("predicted");
  const futurePoints = points.filter((point) => point.predicted !== null);
  const band = futurePoints.length ? `${futurePoints.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)},${point.upper.toFixed(1)}`).join(" ")} ${[...futurePoints].reverse().map((point) => `L${point.x.toFixed(1)},${point.lower.toFixed(1)}`).join(" ")} Z` : "";
  const ticks = [0, .25, .5, .75, 1].map((step) => step * max);
  const labelEvery = Math.max(1, Math.ceil(data.length / 10));
  function move(event) {
    const bounds = wrapperRef.current.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * width;
    let nearest = 0;
    points.forEach((point, index) => { if (Math.abs(point.x - x) < Math.abs(points[nearest].x - x)) nearest = index; });
    setHover(nearest);
  }
  const active = hover === null ? null : data[hover];
  const activePoint = hover === null ? null : points[hover];
  return <div className="ax-trend ax-forecast" ref={wrapperRef} onMouseMove={move} onMouseLeave={() => setHover(null)}>
    <div className="ax-forecast-legend"><span><i className="actual" /> Actual</span><span><i className="forecast" /> Forecast</span><span><i className="interval" /> 80% interval</span></div>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Actual and forecast revenue">
      {ticks.map((tick) => { const y = padding.top + innerHeight - (tick / max) * innerHeight; return <g key={tick}><line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="ax-gridline" /><text x={padding.left - 10} y={y + 4} textAnchor="end" className="ax-axis">{compactNumber(tick)}</text></g>; })}
      {data.map((item, index) => (index % labelEvery === 0 || index === data.length - 1) && <text key={item.date} x={points[index].x} y={height - 10} textAnchor="middle" className="ax-axis">{item.date.slice(5)}</text>)}
      {band && <path d={band} className="ax-forecast-band" />}
      <path d={actualLine} fill="none" stroke={CHART_COLORS[0]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d={forecastLine} fill="none" stroke={CHART_COLORS[2]} strokeWidth="2.5" strokeDasharray="7 5" strokeLinejoin="round" strokeLinecap="round" />
      {activePoint && <line x1={activePoint.x} x2={activePoint.x} y1={padding.top} y2={padding.top + innerHeight} className="ax-crosshair" />}
    </svg>
    {active && <div className="ax-tooltip" style={{ left: `${(activePoint.x / width) * 100}%`, top: `${((activePoint.actual ?? activePoint.predicted) / height) * 100}%` }}><span>{active.date}</span>{active.actual_revenue != null ? <strong>Actual: {fullMoney(active.actual_revenue)}</strong> : <><strong>Forecast: {fullMoney(active.predicted_revenue)}</strong><small>80% range: {fullMoney(active.lower_revenue)} - {fullMoney(active.upper_revenue)}</small></>}</div>}
  </div>;
}

export function DonutChart({ items = [], valueKey = "net_sales", format = compactMoney, centerLabel = "Total" }) {
  const [hover, setHover] = useState(null);
  const total = items.reduce((sum, item) => sum + Number(item[valueKey] || 0), 0);
  if (!items.length || !total) return <div className="ax-empty">No data for this period.</div>;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = items.map((item, index) => {
    const value = Number(item[valueKey] || 0);
    const length = (value / total) * circumference;
    const segment = { item, index, length, offset, color: CHART_COLORS[index % CHART_COLORS.length] };
    offset += length;
    return segment;
  });
  const focus = hover !== null ? items[hover] : null;

  return (
    <div className="ax-donut">
      <svg viewBox="0 0 120 120" role="img" aria-label="Share chart">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#f1ebe5" strokeWidth="16" />
        {segments.map((segment) => (
          <circle
            key={segment.item.label}
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth={hover === segment.index ? 19 : 16}
            strokeDasharray={`${Math.max(segment.length - 1.2, 0)} ${circumference}`}
            strokeDashoffset={-segment.offset}
            transform="rotate(-90 60 60)"
            onMouseEnter={() => setHover(segment.index)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
        <text x="60" y="56" textAnchor="middle" className="ax-donut-label">{focus ? focus.label : centerLabel}</text>
        <text x="60" y="71" textAnchor="middle" className="ax-donut-value">{format(focus ? focus[valueKey] : total)}</text>
      </svg>
      <ul className="ax-legend">
        {segments.map((segment) => (
          <li key={segment.item.label} onMouseEnter={() => setHover(segment.index)} onMouseLeave={() => setHover(null)} className={hover === segment.index ? "active" : ""}>
            <i style={{ background: segment.color }} />
            <span>{segment.item.label}</span>
            <strong>{((Number(segment.item[valueKey] || 0) / total) * 100).toFixed(1)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ items = [], valueKey = "net_sales", format = compactMoney, secondary, limit, color = CHART_COLORS[0] }) {
  const rows = limit ? items.slice(0, limit) : items;
  const max = Math.max(...rows.map((item) => Number(item[valueKey] || 0)), 1);
  if (!rows.length) return <div className="ax-empty">No data for this period.</div>;
  return (
    <ul className="ax-barlist">
      {rows.map((item) => (
        <li key={item.label}>
          <div className="ax-barlist-text">
            <span title={item.label}>{item.label}</span>
            <strong>{format(item[valueKey])}</strong>
          </div>
          <div className="ax-barlist-track">
            <i style={{ width: `${Math.max((Number(item[valueKey] || 0) / max) * 100, 1.5)}%`, background: color }} />
          </div>
          {secondary && <small>{secondary(item)}</small>}
        </li>
      ))}
    </ul>
  );
}
