document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const YEAR_MIN = 1900;
  const YEAR_MAX = 2020;

  const M = { left: 140, right: 18, top: 18, bottom: 44 };

  const startSlider = document.getElementById("startYear");
  const endSlider = document.getElementById("endYear");
  const startLabel = document.getElementById("startYearLabel");
  const endLabel = document.getElementById("endYearLabel");

  const regionSelect = document.getElementById("regionSelect");

  const titleEl = document.querySelector("[data-graph-title]");

  const REGION_URLS = {
    europa: "https://berkeley-earth-temperature.s3.us-west-1.amazonaws.com/Regional/TAVG/europe-TAVG-Trend.txt",
    afrika: "https://berkeley-earth-temperature.s3.us-west-1.amazonaws.com/Regional/TAVG/africa-TAVG-Trend.txt",
    asien: "https://berkeley-earth-temperature.s3.us-west-1.amazonaws.com/Regional/TAVG/asia-TAVG-Trend.txt",
    nordamerika: "https://berkeley-earth-temperature.s3.us-west-1.amazonaws.com/Regional/TAVG/north-america-TAVG-Trend.txt",
    sydamerika: "https://berkeley-earth-temperature.s3.us-west-1.amazonaws.com/Regional/TAVG/south-america-TAVG-Trend.txt",
    oceanien: "https://berkeley-earth-temperature.s3.us-west-1.amazonaws.com/Regional/TAVG/australia-TAVG-Trend.txt",
  };

  const REGION_LABEL = {
    europa: "Europa",
    afrika: "Afrika",
    asien: "Asien",
    nordamerika: "Nordamerika",
    sydamerika: "Sydamerika",
    oceanien: "Oceanien",
    sverige: "Sverige",
    global: "Globalt",
  };

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function pseudoNoise(seed) {
    const x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function buildDemoSeries(label) {
    const years = [];
    const temps = [];
    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
      years.push(y);
      const t = (y - YEAR_MIN) / (YEAR_MAX - YEAR_MIN);
      const accel = Math.max(0, (y - 1970) / (YEAR_MAX - 1970));
      const trend = -0.45 + 0.55 * t + 0.55 * accel;
      const n = (pseudoNoise(y) - 0.5) * 0.10;
      temps.push(trend + n);
    }
    return { years, temps, label };
  }

  function parseBerkeleyTrendTxt(text) {
    const lines = text.split(/\r?\n/);
    const byYear = new Map();

    for (const line of lines) {
      const s = line.trim();
      if (!s || s.startsWith("%")) continue;

      const parts = s.split(/\s+/);
      if (parts.length < 6) continue;

      const year = Number(parts[0]);
      const month = Number(parts[1]);
      const annualAnom = Number(parts[4]);

      if (!Number.isFinite(year) || !Number.isFinite(month)) continue;
      if (!Number.isFinite(annualAnom)) continue;

      if (month === 6) byYear.set(year, annualAnom);
    }

    const years = [];
    const temps = [];

    for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
      if (byYear.has(y)) {
        years.push(y);
        temps.push(byYear.get(y));
      }
    }

    if (years.length < 10) return null;
    return { years, temps };
  }

  const seriesCache = new Map();

  function inferRegionKey() {
    const path = (location.pathname || "").toLowerCase();

    if (path.includes("sverige")) return "sverige";

    if (regionSelect && regionSelect.value) return regionSelect.value;

    return "europa";
  }

  async function getSeries(regionKey) {
    if (seriesCache.has(regionKey)) return seriesCache.get(regionKey);

    if (regionKey === "sverige") {
      const s = buildDemoSeries("Sverige (demo tills SMHI kopplas)");
      seriesCache.set(regionKey, s);
      return s;
    }

    const url = REGION_URLS[regionKey];
    if (!url) {
      const s = buildDemoSeries((REGION_LABEL[regionKey] || regionKey) + " (demo)");
      seriesCache.set(regionKey, s);
      return s;
    }

    try {
      const res = await fetch(url, { cache: "force-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const txt = await res.text();

      const parsed = parseBerkeleyTrendTxt(txt);
      if (!parsed) throw new Error("Parse failed");

      const out = {
        years: parsed.years,
        temps: parsed.temps,
        label: REGION_LABEL[regionKey] || regionKey,
      };

      seriesCache.set(regionKey, out);
      return out;
    } catch (e) {
      const s = buildDemoSeries((REGION_LABEL[regionKey] || regionKey) + " (fallback)");
      seriesCache.set(regionKey, s);
      return s;
    }
  }

  function getVisibleSeries(series, startYear, endYear) {
    const start = clamp(startYear, YEAR_MIN, YEAR_MAX);
    const end = clamp(endYear, YEAR_MIN, YEAR_MAX);

    const visYears = [];
    const visTemps = [];

    for (let i = 0; i < series.years.length; i++) {
      const y = series.years[i];
      if (y >= start && y <= end) {
        visYears.push(y);
        visTemps.push(series.temps[i]);
      }
    }

    return { start, end, visYears, visTemps };
  }

  function niceStep(range) {
    const rough = range / 6;
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const frac = rough / pow;

    let nice;
    if (frac < 1.5) nice = 1;
    else if (frac < 3) nice = 2;
    else if (frac < 7) nice = 5;
    else nice = 10;

    return nice * pow;
  }

  function drawAxesAndGrid(x0, y0, w, h, yMin, yMax) {

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#112519";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);

    const yRange = yMax - yMin;
    const step = niceStep(yRange);
    const yStart = Math.floor(yMin / step) * step;
    const yEnd = Math.ceil(yMax / step) * step;

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;

    const tickX = x0 - 14;

    ctx.font = "12px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "rgba(241,248,244,0.75)";
    ctx.textAlign = "right";

    for (let yVal = yStart; yVal <= yEnd + step / 2; yVal += step) {
      const py = y0 + (1 - (yVal - yMin) / yRange) * h;

      ctx.beginPath();
      ctx.moveTo(x0, py);
      ctx.lineTo(x0 + w, py);
      ctx.stroke();
      ctx.fillText(`${yVal.toFixed(1)}°C`, tickX, py + 4);
    }

    ctx.save();
    const titleX = 34;
    ctx.translate(titleX, y0 + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "rgba(241,248,244,0.85)";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Temperaturavvikelse (anomali)", 0, 0);
    ctx.restore();

    ctx.textAlign = "left";
  }

  function drawLine(visYears, visTemps, x0, y0, w, h, yMin, yMax) {
    const yRange = yMax - yMin;

    const xMinYear = visYears[0];
    const xMaxYear = visYears[visYears.length - 1];
    const xRange = Math.max(1, xMaxYear - xMinYear);

    function xFromYear(year) {
      return x0 + ((year - xMinYear) / xRange) * w;
    }
    function yFromTemp(temp) {
      return y0 + (1 - (temp - yMin) / yRange) * h;
    }

    ctx.strokeStyle = "#4caf50";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.beginPath();
    for (let i = 0; i < visYears.length; i++) {
      const x = xFromYear(visYears[i]);
      const y = yFromTemp(visTemps[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const lastX = xFromYear(xMaxYear);
    const lastY = yFromTemp(visTemps[visTemps.length - 1]);
    ctx.fillStyle = "#81c784";
    ctx.beginPath();
    ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(241,248,244,0.75)";
    ctx.font = "12px system-ui, -apple-system, sans-serif";
    ctx.fillText(String(xMinYear), x0, y0 + h + 28);
    ctx.fillText(String(Math.round((xMinYear + xMaxYear) / 2)), x0 + w / 2 - 14, y0 + h + 28);
    ctx.fillText(String(xMaxYear), x0 + w - 34, y0 + h + 28);
  }

  async function render() {
    const regionKey = inferRegionKey();
    const series = await getSeries(regionKey);

    let startYear = startSlider ? parseInt(startSlider.value, 10) : YEAR_MIN;
    let endYear = endSlider ? parseInt(endSlider.value, 10) : YEAR_MAX;

    startYear = clamp(startYear, YEAR_MIN, YEAR_MAX);
    endYear = clamp(endYear, YEAR_MIN, YEAR_MAX);

    if (startYear > endYear) {

      if (startSlider && endSlider) {
        endYear = startYear;
        endSlider.value = String(endYear);
      } else {
        const tmp = startYear;
        startYear = endYear;
        endYear = tmp;
      }
    }

    if (startLabel) startLabel.textContent = String(startYear);
    if (endLabel) endLabel.textContent = String(endYear);

    const { visYears, visTemps } = getVisibleSeries(series, startYear, endYear);

    if (titleEl) titleEl.textContent = `${series.label}: ${startYear}–${endYear}`;

    if (visYears.length < 2) return;

    let minT = Math.min(...visTemps);
    let maxT = Math.max(...visTemps);
    if (minT === maxT) { minT -= 0.1; maxT += 0.1; }
    const pad = (maxT - minT) * 0.12;
    const yMin = minT - pad;
    const yMax = maxT + pad;

    const x0 = M.left;
    const y0 = M.top;
    const w = canvas.width - M.left - M.right;
    const h = canvas.height - M.top - M.bottom;

    drawAxesAndGrid(x0, y0, w, h, yMin, yMax);
    drawLine(visYears, visTemps, x0, y0, w, h, yMin, yMax);
  }

  if (startSlider) startSlider.addEventListener("input", render);
  if (endSlider) endSlider.addEventListener("input", render);
  if (regionSelect) regionSelect.addEventListener("change", render);

  if (startSlider && !startSlider.value) startSlider.value = String(YEAR_MIN);
  if (endSlider && !endSlider.value) endSlider.value = String(YEAR_MAX);

  render();
});