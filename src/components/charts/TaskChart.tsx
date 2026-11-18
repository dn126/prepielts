import { Fragment } from 'react';
import { ArrowDown, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { ChartData } from '@/content/schema';
import { Badge } from '@/components/ui/Display';

/*
 * Task 1 visuals. Accessibility:
 *  - the SVG is decorative for assistive tech (aria-hidden); the same data is always available as text:
 *    a legend with names (pies: with values) and a data table for line / bar charts;
 *  - series differ by colour (chart tokens, ≥3:1) AND by dash pattern / legend text, never by colour alone;
 *  - no animation, no hover-only tooltips.
 */

type Zone = 'north-west' | 'north' | 'north-east' | 'west' | 'centre' | 'east' | 'south-west' | 'south' | 'south-east';
interface LineBar {
  kind: 'line' | 'bar';
  title: string;
  unit: string;
  categories: string[];
  series: { name: string; values: number[] }[];
}
interface PieData {
  kind: 'pie';
  title: string;
  unit: '%';
  charts: { label: string; slices: { name: string; value: number }[] }[];
}
interface TableData {
  kind: 'table';
  title: string;
  unit?: string;
  columns: string[];
  rows: (string | number)[][];
}
interface ProcessData {
  kind: 'process';
  title: string;
  steps: { label: string; detail?: string }[];
  cyclic?: boolean;
}
interface MapData {
  kind: 'map';
  title: string;
  maps: { label: string; features: { name: string; zone: Zone }[] }[];
}
type Part = LineBar | PieData | TableData | ProcessData | MapData;
type AnyChart = Part | { kind: 'mixed'; title: string; parts: (LineBar | PieData | TableData)[] };

const CHART_COLORS =[1, 2, 3, 4, 5, 6].map((n) => `var(--chart-${n})`);
const DASHES = ['', '8 5', '2 4', '12 4 2 4', '4 4', '1 3'];
const ZONES: Zone[] = ['north-west', 'north', 'north-east', 'west', 'centre', 'east', 'south-west', 'south', 'south-east'];
const AXIS = { tick: { fill: 'var(--text-2)', fontSize: 12 }, stroke: 'var(--border-strong)' };

export function TaskChart({ data }: { data: ChartData }) {
  const { t } = useTranslation();
  const chart = data as unknown as AnyChart;
  return (
    <figure className="card m-0 flex flex-col gap-3 p-4">
      <figcaption className="flex flex-wrap items-start justify-between gap-2">
        <span className="flex flex-col">
          <span lang="en" className="font-extrabold">
            {chart.title}
          </span>
          {'unit' in chart && chart.unit && chart.kind !== 'pie' && (
            <span className="text-sm text-text-2">
              {t('chart.unit')}: <span lang="en">{chart.unit}</span>
            </span>
          )}
        </span>
        <Badge tone="neutral">{t('chart.hypothetical')}</Badge>
      </figcaption>
      {chart.kind === 'mixed' ? (
        chart.parts.map((p, i) => (
          <section key={i} className="flex flex-col gap-2 border-t border-border pt-3">
            <h4 lang="en" className="font-bold">
              {p.title}
              {p.kind !== 'pie' && p.unit ? <span className="font-normal text-text-2"> ({p.unit})</span> : null}
            </h4>
            <ChartPart part={p} />
          </section>
        ))
      ) : (
        <ChartPart part={chart} />
      )}
    </figure>
  );
}

function ChartPart({ part }: { part: Part }) {
  switch (part.kind) {
    case 'line':
    case 'bar':
      return <LineBarChart chart={part} />;
    case 'pie':
      return <PieCharts chart={part} />;
    case 'table':
      return <DataTable caption={part.title} headers={part.columns} rows={part.rows} />;
    case 'process':
      return <ProcessDiagram chart={part} />;
    case 'map':
      return <MapPair chart={part} />;
  }
}

function LineBarChart({ chart }: { chart: LineBar }) {
  const { t } = useTranslation();
  const rows = chart.categories.map((c, i) => ({ category: c, ...Object.fromEntries(chart.series.map((s, j) => [`s${j}`, s.values[i]])) }));
  const common = { data: rows, accessibilityLayer: false, margin: { top: 8, right: 12, left: 0, bottom: 0 } };
  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden inert className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart.kind === 'line' ? (
            <LineChart {...common}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="category" {...AXIS} />
              <YAxis width={40} {...AXIS} />
              {chart.series.map((s, j) => (
                <Line
                  key={s.name}
                  dataKey={`s${j}`}
                  name={s.name}
                  stroke={CHART_COLORS[j % 6]}
                  strokeWidth={2.5}
                  strokeDasharray={DASHES[j % DASHES.length]}
                  dot={{ r: 4, fill: CHART_COLORS[j % 6], strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          ) : (
            <BarChart {...common}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="category" {...AXIS} />
              <YAxis width={40} {...AXIS} />
              {chart.series.map((s, j) => (
                <Bar key={s.name} dataKey={`s${j}`} name={s.name} fill={CHART_COLORS[j % 6]} isAnimationActive={false} />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <Legend items={chart.series.map((s, j) => ({ name: s.name, color: CHART_COLORS[j % 6], dash: chart.kind === 'line' ? DASHES[j % DASHES.length] : undefined }))} line={chart.kind === 'line'} />
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-link">{t('chart.showTable')}</summary>
        <DataTable
          caption={chart.title}
          headers={[t('chart.category'), ...chart.series.map((s) => s.name)]}
          rows={chart.categories.map((c, i) => [c, ...chart.series.map((s) => s.values[i])])}
        />
      </details>
    </div>
  );
}

function Legend({ items, line }: { items: { name: string; color: string; dash?: string; value?: string }[]; line: boolean }) {
  const { t } = useTranslation();
  return (
    <ul aria-label={t('chart.legend')} className="flex flex-wrap gap-x-4 gap-y-1.5">
      {items.map((it) => (
        <li key={it.name} className="flex items-center gap-2 text-sm">
          <svg aria-hidden width="28" height="14" className="shrink-0">
            {line ? (
              <line x1="1" y1="7" x2="27" y2="7" stroke={it.color} strokeWidth="3" strokeDasharray={it.dash || undefined} />
            ) : (
              <rect x="7" y="0" width="14" height="14" rx="3" fill={it.color} />
            )}
          </svg>
          <span lang="en">{it.name}</span>
          {it.value && <span className="font-bold">{it.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function PieCharts({ chart }: { chart: PieData }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {chart.charts.map((c) => (
        <div key={c.label} className="flex flex-col items-center gap-2">
          <p lang="en" className="font-bold">
            {c.label}
          </p>
          <div aria-hidden inert className="h-48 w-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart accessibilityLayer={false}>
                <Pie data={c.slices} dataKey="value" nameKey="name" rootTabIndex={-1} outerRadius="95%" startAngle={90} endAngle={-270} isAnimationActive={false} stroke="var(--surface)" strokeWidth={2}>
                  {c.slices.map((s, k) => (
                    <Cell key={s.name} fill={CHART_COLORS[k % 6]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <Legend line={false} items={c.slices.map((s, k) => ({ name: s.name, color: CHART_COLORS[k % 6], value: `${s.value}%` }))} />
        </div>
      ))}
    </div>
  );
}

export function DataTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border" tabIndex={0} role="region" aria-label={caption}>
      <table lang="en" className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-surface-2">
            {headers.map((h) => (
              <th key={h} scope="col" className="border-b border-border px-3 py-2 font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-border last:border-b-0">
              {row.map((cell, c) =>
                c === 0 ? (
                  <th key={c} scope="row" className="px-3 py-2 font-semibold">
                    {cell}
                  </th>
                ) : (
                  <td key={c} className="px-3 py-2 tabular-nums">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProcessDiagram({ chart }: { chart: ProcessData }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1">
      <ol className="flex flex-col">
        {chart.steps.map((s, i) => (
          <Fragment key={s.label}>
            <li className="flex items-start gap-3 rounded-xl bg-surface-2 p-3">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-on-primary">
                {i + 1}
              </span>
              <span lang="en" className="flex flex-col">
                <span className="font-bold">{s.label}</span>
                {s.detail && <span className="text-text-2">{s.detail}</span>}
              </span>
            </li>
            {i < chart.steps.length - 1 && (
              <li aria-hidden className="flex justify-center py-0.5 text-text-2">
                <ArrowDown className="size-5" />
              </li>
            )}
          </Fragment>
        ))}
      </ol>
      {chart.cyclic && (
        <p className="mt-2 flex items-center gap-2 font-semibold text-text-2">
          <RotateCcw aria-hidden className="size-5 shrink-0" />
          {t('chart.cyclic')}
        </p>
      )}
    </div>
  );
}

function MapPair({ chart }: { chart: MapData }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {chart.maps.map((m) => (
        <section key={m.label} aria-label={m.label} className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p lang="en" className="font-bold">
              {m.label}
            </p>
            <span className="text-sm font-bold text-text-2">↑ {t('chart.north')}</span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-border-strong p-1">
            {ZONES.map((z) => {
              const here = m.features.filter((f) => f.zone === z);
              return (
                <div key={z} className="flex min-h-20 flex-col gap-1 rounded-lg bg-surface-2 p-1.5">
                  <p className="text-xs text-text-2">{t(`chart.zone.${z}`)}</p>
                  {here.length > 0 && (
                    <ul lang="en" className="flex flex-col gap-1">
                      {here.map((f) => (
                        <li key={f.name} className="rounded-md bg-surface px-1.5 py-0.5 text-xs font-semibold leading-snug break-words">
                          {f.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
