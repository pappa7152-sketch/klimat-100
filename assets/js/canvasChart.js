import { formatNumber } from "./common.js";

export class CanvasChart {
  constructor({ canvas, tooltipEl }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.tooltipEl = tooltipEl;

    this.series = [];
    this.yLabel = "";
    this.note = "";
    this.selectedYear = null;

    this.padding = { top: 18, right: 16, bottom: 28, left: 44 };
    this.dpr = Math.max(1, window.devicePixelRatio || 1);

    this._mouse = { x: 0, y: 0, inside: false };

    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.canvas);

    this.canvas.addEventListener("mousemove", (e) => this.onMove(e));
    this.canvas.addEventListener("mouseleave", () => this.onLeave());
  }

  setData({ series, yLabel, note, selectedYear }) {
    this.series = series;
    this.yLabel = yLabel || "";
    this.note = note || "";
    this.selectedYear = selectedYear ?? null;
    this.render();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(220, Math.floor(rect.height));

    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.render();
  }

  getPlotRect() {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const p = this.padding;
    return { x: p.left, y: p.top, w: w - p.left - p.right, h: h - p.top - p.bottom };
  }

  computeBounds() {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (const s of this.series) {
      for (const pt of s.points) {
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
        minX = Math.min(minX, pt.x);
        maxX = Math.max(maxX, pt.x);
        minY = Math.min(minY, pt.y);
        maxY = Math.max(maxY, pt.y);
      }
    }

    if (!Number.isFinite(minX)) return { minX: 0, maxX: 1, minY: 0, maxY: 1 };

    const yPad = (maxY - minY) * 0.08 || 0.5;
    return { minX, maxX, minY: minY - yPad, maxY: maxY + yPad };
  }

  mapX(x, bounds, plot) {
    return plot.x + ((x - bounds.minX) / (bounds.maxX - bounds.minX || 1)) * plot.w;
  }
  mapY(y, bounds, plot) {
    return plot.y + (1 - ((y - bounds.minY) / (bounds.maxY - bounds.minY || 1))) * plot.h;
  }

  drawAxes(bounds, plot) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = "rgba(234,241,255,0.16)";
    ctx.fillStyle = "rgba(234,241,255,0.70)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y);
    ctx.lineTo(plot.x, plot.y + plot.h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y + plot.h);
    ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
    ctx.stroke();

    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const t = i / ticks;
      const y = plot.y + t * plot.h;
      const v = bounds.maxY - t * (bounds.maxY - bounds.minY);

      ctx.strokeStyle = "rgba(234,241,255,0.10)";
      ctx.beginPath();
      ctx.moveTo(plot.x, y);
      ctx.lineTo(plot.x + plot.w, y);
      ctx.stroke();

      ctx.fillStyle = "rgba(234,241,255,0.70)";
      ctx.font = "12px system-ui";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(formatNumber(v, 2), plot.x - 8, y);
    }

    const xSpan = bounds.maxX - bounds.minX;
    const approx = 6;
    const step = Math.max(1, Math.round(xSpan / approx));

    ctx.fillStyle = "rgba(234,241,255,0.70)";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "12px system-ui";
    for (let x = Math.ceil(bounds.minX / step) * step; x <= bounds.maxX; x += step) {
      const px = this.mapX(x, bounds, plot);
      ctx.fillText(String(x), px, plot.y + plot.h + 8);
    }

    if (this.yLabel) {
      ctx.save();
      ctx.translate(14, plot.y + plot.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(234,241,255,0.65)";
      ctx.font = "12px system-ui";
      ctx.fillText(this.yLabel, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  drawSeries(bounds, plot) {
    const ctx = this.ctx;
    const colors = ["rgba(155,210,255,0.95)", "rgba(199,240,255,0.80)"];

    this.series.forEach((s, si) => {
      const pts = s.points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
      if (pts.length < 2) return;

      ctx.save();
      ctx.strokeStyle = colors[si % colors.length];
      ctx.lineWidth = 2;
      ctx.beginPath();

      pts.forEach((p, i) => {
        const x = this.mapX(p.x, bounds, plot);
        const y = this.mapY(p.y, bounds, plot);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });

      ctx.stroke();
      ctx.restore();
    });

    if (this.selectedYear != null) {
      const x = this.mapX(this.selectedYear, bounds, plot);
      ctx.save();
      ctx.strokeStyle = "rgba(234,241,255,0.35)";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x, plot.y);
      ctx.lineTo(x, plot.y + plot.h);
      ctx.stroke();
      ctx.restore();
    }
  }

  nearestPoint(bounds, plot, mx, my) {
    let best = null;
    let bestD = Infinity;

    for (let si = 0; si < this.series.length; si++) {
      const s = this.series[si];
      for (const p of s.points) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        const x = this.mapX(p.x, bounds, plot);
        const y = this.mapY(p.y, bounds, plot);
        const dx = x - mx;
        const dy = y - my;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = { ...p, sx: x, sy: y, seriesLabel: s.label, seriesIndex: si };
        }
      }
    }

    const threshold = 18 * 18;
    return (best && bestD <= threshold) ? best : null;
  }

  drawHover(point) {
    if (!point) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "rgba(234,241,255,0.95)";
    ctx.beginPath();
    ctx.arc(point.sx, point.sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  setTooltip(point) {
    if (!this.tooltipEl) return;

    if (!point) {
      this.tooltipEl.style.opacity = "0";
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const left = (point.sx / rect.width) * rect.width;
    const top = (point.sy / rect.height) * rect.height;

    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
    this.tooltipEl.style.opacity = "1";
    this.tooltipEl.innerHTML = `
      <strong>${point.seriesLabel}</strong><br>
      År: <strong>${point.x}</strong><br>
      Värde: <strong>${formatNumber(point.y, 2)}</strong>
      ${point.meta ? `<small>${point.meta}</small>` : ``}
    `;
  }

  render() {
    const ctx = this.ctx;
    const rect = this.canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    const plot = this.getPlotRect();
    const bounds = this.computeBounds();

    ctx.save();
    ctx.fillStyle = "rgba(15,27,45,0.15)";
    ctx.fillRect(plot.x, plot.y, plot.w, plot.h);
    ctx.restore();

    this.drawAxes(bounds, plot);
    this.drawSeries(bounds, plot);

    const hover = this._mouse.inside ? this.nearestPoint(bounds, plot, this._mouse.x, this._mouse.y) : null;
    this.drawHover(hover);
    this.setTooltip(hover);

    if (this.note) {
      ctx.save();
      ctx.fillStyle = "rgba(234,241,255,0.55)";
      ctx.font = "12px system-ui";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(this.note, plot.x, plot.y + plot.h + 22);
      ctx.restore();
    }
  }

  onMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this._mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top, inside: true };
    this.render();
  }

  onLeave() {
    this._mouse.inside = false;
    this.setTooltip(null);
    this.render();
  }
}