export function buildGridSvg(width: number, height: number, cols: number, rows: number, opacity = 0.09): string {
  const stepX = width / cols;
  const stepY = height / rows;
  const lines: string[] = [];

  for (let i = 0; i <= rows; i++) {
    const y = (i * stepY).toFixed(1);
    lines.push(`<path d="M0 ${y}L${width} ${y}" stroke="#000000" stroke-opacity="${opacity}" stroke-width="1" />`);
  }
  for (let j = 0; j <= cols; j++) {
    const x = (j * stepX).toFixed(1);
    lines.push(`<path d="M${x} 0L${x} ${height}" stroke="#000000" stroke-opacity="${opacity}" stroke-width="1" />`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">${lines.join('')}</svg>`;
}

export function buildWaveSvg(bars = 42, width = 220, height = 24): string {
  const step = width / bars;
  const barW = Math.max(1.5, step * 0.42);
  const rects: string[] = [];

  for (let i = 0; i < bars; i++) {
    const phase = i / (bars - 1);
    const envelope = Math.sin(phase * Math.PI);
    const detail = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.43 + 0.6));
    const h = Math.max(3, Math.round(height * (0.18 + 0.82 * envelope * detail)));
    const x = (i * step + (step - barW) / 2).toFixed(1);
    const y = (height - h).toFixed(1);
    rects.push(`<path d="M${x} ${y}h${barW.toFixed(1)}v${h}h-${barW.toFixed(1)}z" fill="#000000" fill-opacity="0.45" />`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">${rects.join('')}</svg>`;
}

export const HERO_GRID_SVG = buildGridSvg(1440, 620, 18, 8, 0.06);
export const FOOTER_GRID_ROWS_SVG = buildGridSvg(1440, 520, 0, 9, 0.075).replace(/MNaN/g, 'M0');
export const FOOTER_GRID_SVG = buildGridSvg(1440, 520, 20, 8, 0.075);
export const FOOTER_WAVE_SVG = buildWaveSvg(40, 218, 22);
