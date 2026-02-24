import { setActiveNav, el, formatNumber, debounce } from "../common.js";
import { CanvasChart } from "../canvasChart.js";
import { DATASETS } from "../sources.js";

setActiveNav();

const canvas = el("chart");
const tooltip = el("tooltip");
const chart = new CanvasChart({ canvas, tooltipEl: tooltip });

const regionSelect = el("regionSelect");
const yearRange = el("yearRange");
const yearValue = el("yearValue");
const intervalSelect = el("intervalSelect");
const status = el("status");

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
  const regionName = regionSelect.value;
  const all = DATASETS.regions[regionName] || DATASETS.regions["Europe"];

  const intervalMode = intervalSelect.value;
  const filtered = filterByInterval(all, intervalMode);

  applyRangeLimits(filtered);

  const selYear = Number(yearRange.value);
  yearValue.textContent = String(selYear);

  const selected = getPointByYear(filtered, selYear) || getPointByYear(all, selYear);

  chart.setData({
    series: [{ label: `${regionName} (anomali)`, points: filtered }],
    yLabel: "Anomali (°C)",
    note: "Offline: regionjämförelse. Se källor för exakta dataset.",
    selectedYear: selYear
  });

  if (selected) {
    status.innerHTML = `
      <div class="statline">
        <div>Region: <strong>${regionName}</strong></div>
        <div>Valt år: <strong>${selected.x}</strong></div>
        <div>Anomali: <strong>${formatNumber(selected.y, 2)}°C</strong></div>
        <div><small>${selected.meta || ""}</small></div>
      </div>
    `;
  }
}

const rerender = debounce(render, 60);
regionSelect.addEventListener("change", rerender);
yearRange.addEventListener("input", rerender);
intervalSelect.addEventListener("change", rerender);

render();