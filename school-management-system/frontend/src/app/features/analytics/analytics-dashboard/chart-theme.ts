import { ChartOptions } from 'chart.js';

export interface ChartColors {
  primary: string;
  primaryFill: string;
  secondary: string;
}

const token = (name: string, alpha = 1): string => {
  const channels = getComputedStyle(document.documentElement).getPropertyValue(`--c-${name}`).trim();
  return `rgb(${channels} / ${alpha})`;
};

// Canvas can't use CSS variables, so the current theme is read out of styles.css.
export function chartColors(): ChartColors {
  return { primary: token('chart-1'), primaryFill: token('chart-1', 0.1), secondary: token('chart-2') };
}

export function chartOptions({ legend = false } = {}): ChartOptions {
  const text = { color: token('mute'), font: { family: 'Manrope, sans-serif', size: 12 } };

  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 240 },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: legend,
        align: 'start',
        labels: { ...text, color: token('soft'), usePointStyle: true, pointStyle: 'circle', boxWidth: 6, boxHeight: 6 }
      },
      tooltip: {
        backgroundColor: token('card'),
        titleColor: token('ink'),
        bodyColor: token('soft'),
        borderColor: token('line'),
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        usePointStyle: true
      }
    },
    scales: {
      x: { grid: { display: false }, border: { color: token('line') }, ticks: { ...text, maxRotation: 0, autoSkipPadding: 16 } },
      y: { beginAtZero: true, grid: { color: token('line') }, border: { display: false }, ticks: { ...text, precision: 0, maxTicksLimit: 6 } }
    }
  };
}
