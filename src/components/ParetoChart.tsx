import { useEffect, useRef, useState } from 'react';
import {
  Chart as ChartJS,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions,
  type ScatterDataPoint,
  type PointStyle,
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { Scatter } from 'react-chartjs-2';
import { ALL_ROUTES, ROUTE_COLOR } from '../engine/model';
import { QueryResult, StrategyRow } from '../engine/query';
import { iconUrl } from '../lib/prices';
import { fmt, recipeNumbers } from '../lib/format';
import type { TooltipModel } from 'chart.js';

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend, annotationPlugin);

type NamedPoint = ScatterDataPoint & { name: string; row: StrategyRow };

interface Props {
  query: QueryResult;
  showNonPareto: boolean;
  nameToIcon: Map<string, string>;
  /** Override tooltip recipe numbers; defaults to numbering off the passed rows. */
  recipeNumber?: Map<string, number>;
}

const toPoint = (r: StrategyRow): NamedPoint => ({
  x: r.profitPerHour,
  y: r.xpSel,
  name: r.targetItem,
  row: r,
});

export default function ParetoChart({ query, showNonPareto, nameToIcon, recipeNumber: recipeNumberProp }: Props) {
  const [iconImages, setIconImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const tooltipRef = useRef<HTMLDivElement>(null);

  const { rows, front } = query;
  const frontRows = rows.filter(r => front.has(r.key));
  const recipeNumber = recipeNumberProp ?? recipeNumbers(rows);

  // Preload icons for all front items
  useEffect(() => {
    const toLoad: [string, string][] = [];
    for (const r of frontRows) {
      const icon = nameToIcon.get(r.targetItem);
      if (icon && !iconImages.has(r.targetItem)) toLoad.push([r.targetItem, icon]);
    }
    if (toLoad.length === 0) return;

    let pending = toLoad.length;
    const loaded = new Map(iconImages);

    for (const [name, icon] of toLoad) {
      const img = new Image();
      img.onload = () => {
        loaded.set(name, img);
        if (--pending === 0) setIconImages(new Map(loaded));
      };
      img.onerror = () => {
        if (--pending === 0) setIconImages(new Map(loaded));
      };
      img.src = iconUrl(icon);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, nameToIcon]);

  const datasets: ChartData<'scatter'>['datasets'] = [];

  // One dashed line through the global front
  const frontSorted = [...frontRows].sort((a, b) => a.profitPerHour - b.profitPerHour);
  if (frontSorted.length > 0) {
    datasets.push({
      label: 'Pareto front',
      data: frontSorted.map(toPoint),
      pointRadius: 0,
      pointHitRadius: 0,
      showLine: true,
      borderColor: 'rgba(230,230,230,0.45)',
      borderDash: [5, 5],
      borderWidth: 1.5,
      fill: false,
    });
  }

  for (const route of ALL_ROUTES) {
    const color = ROUTE_COLOR[route];
    const routeFront = frontRows.filter(r => r.routeLabel === route);
    const routeRest = rows.filter(r => r.routeLabel === route && !front.has(r.key));

    if (showNonPareto && routeRest.length > 0) {
      datasets.push({
        label: `${route} (all)`,
        data: routeRest.map(toPoint),
        pointRadius: 4,
        pointHitRadius: 10,
        pointBackgroundColor: `${color}55`,
        pointBorderWidth: 0,
        showLine: false,
      });
    }

    if (routeFront.length > 0) {
      datasets.push({
        label: route,
        data: routeFront.map(toPoint),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pointStyle: ((ctx: any) => {
          const pt = ctx.raw as NamedPoint;
          return (iconImages.get(pt.name) as PointStyle) ?? 'circle';
        }) as unknown as PointStyle,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pointRadius: ((ctx: any) => {
          const pt = ctx.raw as NamedPoint;
          return iconImages.has(pt.name) ? 12 : 7;
        }) as unknown as number,
        pointBackgroundColor: color,
        pointBorderColor: color,
        pointHitRadius: 14,
        showLine: false,
      });
    }
  }

  const options: ChartOptions<'scatter'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: {
      mode: 'point',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#e6e6e6',
          usePointStyle: true,
          generateLabels(chart) {
            return ChartJS.defaults.plugins.legend.labels.generateLabels(chart)
              .filter(item => !item.text.endsWith('(all)') && item.text !== 'Pareto front')
              .map(item => ({
                ...item,
                pointStyle: 'circle' as PointStyle,
                fontColor: (item.fillStyle as string) ?? '#e6e6e6',
              }));
          },
        },
      },
      tooltip: {
        enabled: false,
        external(context: { chart: ChartJS; tooltip: TooltipModel<'scatter'> }) {
          const el = tooltipRef.current;
          if (!el) return;
          const { tooltip } = context;

          if (tooltip.opacity === 0) {
            el.style.opacity = '0';
            return;
          }

          const pt = tooltip.dataPoints?.[0]?.raw as NamedPoint | undefined;
          if (pt) {
            const r = pt.row;
            const color = ROUTE_COLOR[r.routeLabel];
            el.innerHTML = `
              <div class="chart-tooltip-title">${pt.name} #${recipeNumber.get(r.key)}</div>
              <span class="badge" style="background:${color}26;color:${color}">${r.routeLabel}</span>
              <div class="chart-tooltip-line">Profit: ${fmt(r.profitPerHour)} gp/hr</div>
              <div class="chart-tooltip-line">XP: ${fmt(r.xpSel)} xp/hr</div>
            `;
          }

          el.style.opacity = '1';
          el.style.left = `${tooltip.caretX}px`;
          el.style.top = `${tooltip.caretY}px`;
        },
      },
      annotation: {
        annotations: {
          breakEven: {
            type: 'line',
            xMin: 0, xMax: 0,
            borderColor: 'rgba(239,83,80,0.5)',
            borderWidth: 1,
            borderDash: [4, 4],
            label: {
              content: 'break-even',
              display: true,
              color: '#ef5350',
              font: { size: 10 },
              position: 'end',
              backgroundColor: 'transparent',
            },
          },
        },
      },
    },
    scales: {
      x: {
        title: { display: true, text: 'Profit (gp/hr)', color: '#8b949e' },
        ticks: {
          color: '#8b949e',
          callback: (v) => fmt(Number(v)),
        },
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
      y: {
        min: 0,
        title: { display: true, text: 'XP/hr', color: '#8b949e' },
        ticks: {
          color: '#8b949e',
          callback: (v) => fmt(Number(v)),
        },
        grid: { color: 'rgba(255,255,255,0.05)' },
      },
    },
  };

  return (
    <div className="chart-panel">
      <div className="chart-wrap">
        <Scatter data={{ datasets }} options={options} />
        <div ref={tooltipRef} className="chart-tooltip" />
      </div>
    </div>
  );
}
