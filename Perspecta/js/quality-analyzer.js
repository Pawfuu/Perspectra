// A local image heuristic only. No recognition or document accuracy prediction.
export function analyzeQuality({ data, width, height }) {
  const luma = k => 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
  let sum = 0, squared = 0, edgeEnergy = 0, strongChanges = 0;
  function measureChange(delta) {
    edgeEnergy += delta * delta;
    if (Math.abs(delta) >= 16) strongChanges++;
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = 4 * (y * width + x);
      const value = luma(k);
      sum += value;
      squared += value * value;
      if (x) measureChange(value - luma(k - 4));
      if (y) measureChange(value - luma(k - width * 4));
    }
  }
  const n = width * height;
  const brightness = sum / n;
  const contrast = Math.sqrt(Math.max(0, squared / n - brightness ** 2));
  const neighbors = 2 * n - width - height;
  const edges = neighbors ? Math.sqrt(edgeEnergy / neighbors) : 0;
  const changeFraction = neighbors ? strongChanges / neighbors : 0;
  const metrics = { brightness, contrast, edges, changeFraction };
  if (Math.min(width, height) < 16) {
    return { ...metrics, score: null, tip: "Too few pixels to estimate quality. Include more of the page." };
  }
  if (contrast < 3) {
    return { ...metrics, score: null, tip: "Almost uniform. Check the crop and exposure." };
  }
  // Dense noise and repeating stripes can otherwise maximize the edge score.
  if (changeFraction > 0.30) {
    return { ...metrics, score: null, tip: "Dense variations. Check for noise or repetitive patterns." };
  }
  const checks = [
    [brightness / 150, "Increase the lighting."],
    [contrast / 45, "Improve text contrast."],
    [edges / 25, "Check focus and hold the camera steady."]
  ];
  // Share the same capped contributions with the report, before sorting by weakness.
  const contributions = checks.map(([value]) => Math.min(1, value));
  checks.sort((a, b) => a[0] - b[0]);
  const score = Math.round(100 * checks.reduce((s, [value]) => s + Math.min(1, value), 0) / checks.length);
  const tip = checks[0][0] < 1 ? checks[0][1] : "Review small text at full size.";
  return { ...metrics, score, contributions, tip };
}
