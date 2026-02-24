import { setActiveNav, el, formatNumber, debounce } from "../common.js";
import { CanvasChart } from "../canvasChart.js";
import { DATASETS } from "../sources.js";

setActiveNav();

const canvas = el("chart");
const tooltip = el("tooltip");
const chart = new CanvasChart({ canvas, tooltipEl: tooltip });

const yearRange = el("yearRange");
const yearValue = el("yearValue");
const intervalSelect = el("intervalSelect");
const status = el("status");

const pointsAll = DATASETS.global;

function applyRangeLimits(points) {
  const years = points.map(p => p.x);
  const minY = Math.min(...years);
  const maxY = Math.max(...years);

  yearRange.min = String(minY);
  yearRange.max = String(maxY);

  if (!yearRange.value) yearRange.value = String(maxY);
  yearValue.textContent = yearRange.value;
}

function filterByInterval(points, intervalMode) {
  if (!points.length) return points;
  const maxYear = Math.max(...points.map(p => p.x));
  if (intervalMode === "100") {
    const minYear = maxYear - 99;
    return points.filter(p => p.x >= minYear);
  }
  if (intervalMode === "1970") return points.filter(p => p.x >= 1970);
  return points;
}

function getPointByYear(points, year) {
  return points.find(p => p.x === year) || null;
}

function render() {
  const intervalMode = intervalSelect.value;
  const filtered = filterByInterval(pointsAll, intervalMode);

  applyRangeLimits(filtered);

  const selYear = Number(yearRange.value);
  yearValue.textContent = String(selYear);

  const selected = getPointByYear(filtered, selYear) || getPointByYear(pointsAll, selYear);

  chart.setData({
    series: [{ label: "Global temperaturanomali", points: filtered }],
    yLabel: "Anomali (°C)",
    note: "Offline: interaktiv trendvisning (illustrativ serie). Se källor för metod.",
    selectedYear: selYear
  });

  if (selected) {
    status.innerHTML = `
      <div class="statline">
        <div>Valt år: <strong>${selected.x}</strong></div>
        <div>Global anomali: <strong>${formatNumber(selected.y, 2)}°C</strong></div>
        <div><small>${selected.meta || ""}</small></div>
      </div>
    `;
  }
}

const rerender = debounce(render, 60);
yearRange.addEventListener("input", rerender);
intervalSelect.addEventListener("change", rerender);

render();