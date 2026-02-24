export const SOURCES = {
  smhiSwedenWarming: "https://www.smhi.se/kunskapsbanken/klimat/sveriges-klimat/temperaturens-okning-i-sverige-sedan-1800-talet",
  smhiObservedChangePdf: "https://www.smhi.se/download/18.18f5a56618fc9f08e832cbc3/1717804715501/Klimatologi_69%20Observerad%20klimatf%C3%B6r%C3%A4ndring%20i%20Sverige%2018602021.pdf",
  ipccSr15Spm: "https://www.ipcc.ch/sr15/chapter/spm/",
  berkeleyData: "https://berkeleyearth.org/data/",
  eeaTemps: "https://www.eea.europa.eu/en/analysis/indicators/global-and-european-temperatures"
};

export const DATASETS = {
  global: makeSeries(1926, [
    [1926, -0.18],
    [1935, -0.05],
    [1940,  0.06],
    [1950, -0.02],
    [1965, -0.04],
    [1975,  0.02],
    [1985,  0.20],
    [1995,  0.35],
    [2005,  0.55],
    [2015,  0.90],
    [2020,  1.05],
    [2025,  1.22]
  ], "Global temperaturanomali (illustrativ årsserie, °C)"),

  sweden: makeSeries(1926, [
    [1926, -0.25],
    [1935, -0.02],
    [1940,  0.18],
    [1950, -0.05],
    [1965, -0.02],
    [1975,  0.10],
    [1985,  0.32],
    [1995,  0.55],
    [2005,  0.70],
    [2015,  1.05],
    [2020,  1.20],
    [2025,  1.35]
  ], "Sverige temperaturanomali (illustrativ årsserie, °C)"),

  regions: {
    "Europe": makeSeries(1926, [
      [1926, -0.20],
      [1940,  0.10],
      [1955, -0.05],
      [1975,  0.05],
      [1985,  0.30],
      [1995,  0.45],
      [2005,  0.65],
      [2015,  1.05],
      [2025,  1.35]
    ], "Europa (illustrativ årsserie, °C)"),
    "Africa": makeSeries(1926, [
      [1926, -0.10],
      [1940,  0.00],
      [1955, -0.05],
      [1975,  0.02],
      [1985,  0.18],
      [1995,  0.28],
      [2005,  0.42],
      [2015,  0.72],
      [2025,  0.95]
    ], "Afrika (illustrativ årsserie, °C)"),
    "Asia": makeSeries(1926, [
      [1926, -0.18],
      [1940,  0.02],
      [1955, -0.06],
      [1975,  0.03],
      [1985,  0.22],
      [1995,  0.38],
      [2005,  0.58],
      [2015,  0.95],
      [2025,  1.25]
    ], "Asien (illustrativ årsserie, °C)"),
    "North America": makeSeries(1926, [
      [1926, -0.20],
      [1940,  0.05],
      [1955, -0.10],
      [1975,  0.00],
      [1985,  0.22],
      [1995,  0.35],
      [2005,  0.52],
      [2015,  0.85],
      [2025,  1.10]
    ], "Nordamerika (illustrativ årsserie, °C)"),
    "South America": makeSeries(1926, [
      [1926, -0.12],
      [1940,  0.00],
      [1955, -0.06],
      [1975,  0.02],
      [1985,  0.15],
      [1995,  0.25],
      [2005,  0.38],
      [2015,  0.62],
      [2025,  0.82]
    ], "Sydamerika (illustrativ årsserie, °C)"),
    "Australia": makeSeries(1926, [
      [1926, -0.10],
      [1940,  0.02],
      [1955, -0.05],
      [1975,  0.05],
      [1985,  0.22],
      [1995,  0.30],
      [2005,  0.45],
      [2015,  0.72],
      [2025,  0.92]
    ], "Australien (illustrativ årsserie, °C)"),
    "Antarctica": makeSeries(1926, [
      [1926, -0.08],
      [1940,  0.00],
      [1955, -0.05],
      [1975,  0.00],
      [1985,  0.08],
      [1995,  0.12],
      [2005,  0.18],
      [2015,  0.28],
      [2025,  0.35]
    ], "Antarktis (illustrativ årsserie, °C)")
  }
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function makeSeries(startYear, anchors, metaLabel) {
  const anchorMap = new Map(anchors.map(a => [a[0], a[1]]));
  const years = anchors.map(a => a[0]).sort((a,b)=>a-b);
  const minY = years[0];
  const maxY = years[years.length - 1];

  const points = [];
  for (let y = minY; y <= maxY; y++) {
    if (anchorMap.has(y)) {
      points.push({ x: y, y: anchorMap.get(y), meta: metaLabel });
      continue;
    }
    const leftYear = findLeft(years, y);
    const rightYear = findRight(years, y);
    if (leftYear == null || rightYear == null) {
      points.push({ x: y, y: NaN, meta: metaLabel });
      continue;
    }
    const t = (y - leftYear) / (rightYear - leftYear);
    const v = lerp(anchorMap.get(leftYear), anchorMap.get(rightYear), t);
    points.push({ x: y, y: v, meta: metaLabel });
  }

  if (points.length && points[0].x > startYear) {
    const first = points[0];
    for (let y = startYear; y < first.x; y++) {
      points.unshift({ x: y, y: first.y, meta: metaLabel });
    }
  }
  return points;
}

function findLeft(sortedYears, y) {
  let left = null;
  for (const yr of sortedYears) {
    if (yr <= y) left = yr;
    else break;
  }
  return left;
}
function findRight(sortedYears, y) {
  for (const yr of sortedYears) {
    if (yr >= y) return yr;
  }
  return null;
}