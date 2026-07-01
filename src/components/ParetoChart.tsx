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
import { Result } from '../lib/economics';
import { BarSource, iconUrl, SOURCE_COLOR, SOURCE_LABEL } from '../lib/prices';
import { fmt } from '../lib/format';
import type { TooltipModel } from 'chart.js';

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend, annotationPlugin);

type NamedPoint = ScatterDataPoint & { name: string; result: Result };

interface Props {
  perSource: Map<BarSource, { results: Result[]; front: Set<string> }>;
  showNonPareto: boolean;
  nameToIcon: Map<string, string>;
}

export default function ParetoChart({ perSource, showNonPareto, nameToIcon }: Props) {
  const [iconImages, setIconImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Preload icons for all front items
  useEffect(() => {
    const toLoad: [string, string][] = [];
    for (const [, { results, front }] of perSource) {
      for (const r of results) {
        if (front.has(r.name)) {
          const icon = nameToIcon.get(r.name);
          if (icon && !iconImages.has(r.name)) toLoad.push([r.name, icon]);
        }
      }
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
  }, [perSource, nameToIcon]);

  const datasets: ChartData<'scatter'>['datasets'] = [];

  for (const [source, { results, front }] of perSource) {
    const color = SOURCE_COLOR[source];
    const label = SOURCE_LABEL[source];

    const frontItems = results
      .filter(r => front.has(r.name))
      .sort((a, b) => a.profit - b.profit);

    const nonFrontItems = results.filter(r => !front.has(r.name));

    if (showNonPareto && nonFrontItems.length > 0) {
      datasets.push({
        label: `${label} (all)`,
        data: nonFrontItems.map(r => ({ x: r.profit, y: r.xp, name: r.name, result: r } as NamedPoint)),
        pointRadius: 4,
        pointHitRadius: 10,
        pointBackgroundColor: `${color}55`,
        pointBorderWidth: 0,
        showLine: false,
        // @ts-expect-error legend filter handles this
        hideInLegend: true,
      });
    }

    if (frontItems.length > 0) {
      datasets.push({
        label,
        data: frontItems.map(r => ({ x: r.profit, y: r.xp, name: r.name, result: r } as NamedPoint)),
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
        showLine: true,
        borderColor: color,
        borderDash: [5, 5],
        borderWidth: 1.5,
        fill: false,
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
              .filter(item => !item.text.endsWith('(all)'))
              .map(item => ({
                ...item,
                pointStyle: 'line',
                lineDash: [5, 5],
                lineWidth: 1.5,
                fontColor: item.strokeStyle as string,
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
            const r = pt.result;
            const color = SOURCE_COLOR[r.source];
            el.innerHTML = `
              <div class="chart-tooltip-title">${pt.name}</div>
              <span class="badge" style="background:${color}26;color:${color}">${SOURCE_LABEL[r.source]}</span>
              <div class="chart-tooltip-line">Profit: ${fmt(r.profit)} gp/hr</div>
              <div class="chart-tooltip-line">XP: ${fmt(r.xp)} xp/hr</div>
            `;
          }

          el.style.opacity = '1';
          el.style.left = `${tooltip.caretX}px`;
          el.style.top = `${tooltip.caretY}px`;
        },
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
