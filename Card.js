/* ENKUVITE — printable invitation card (5×7 in at 300 dpi) and PNG / PDF export. */
'use strict';
const Card = (() => {
  const W = 1500, H = 2100;
  const DISPLAY = '"Cormorant Garamond","Noto Serif Ethiopic",serif';
  const BODY = '"Jost","Noto Sans Ethiopic",sans-serif';

  /* Word-wrap that also breaks very long words. */
  function wrap(g, text, max) {
    const lines = []; let line = '';
    for (let word of String(text).split(/\s+/)) {
      const test = line ? line + ' ' + word : word;
      if (g.measureText(test).width <= max) { line = test; continue; }
      if (line) lines.push(line);
      line = '';
      for (const ch of word) {
        if (g.measureText(line + ch).width > max) { lines.push(line); line = ''; }
        line += ch;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  async function draw(canvas, info, theme) {
    const text = Object.values(info).join(' ');
    try {
      await Promise.all([`600 80px ${DISPLAY}`, `400 40px ${BODY}`].map(f => document.fonts.load(f, text)));
    } catch { /* system fonts are an acceptable fallback */ }

    const g = canvas.getContext('2d');
    g.fillStyle = theme.background; g.fillRect(0, 0, W, H);
    g.strokeStyle = theme.accent;
    g.lineWidth = 6; g.strokeRect(60, 60, W - 120, H - 120);
    g.lineWidth = 2; g.strokeRect(82, 82, W - 164, H - 164);
    /* arch, echoing the website's doorway */
    g.beginPath(); g.moveTo(150, 1950); g.lineTo(150, 750);
    g.arc(W / 2, 750, 600, Math.PI, 0); g.lineTo(1350, 1950); g.closePath(); g.stroke();

    /* Lay out as blocks first so long text shrinks to fit instead of overlapping. */
    const blocks = [
      [info.eyebrow, 48, BODY, 400, theme.accent, 50],
      [info.names, 150, DISPLAY, 600, theme.text, 60],
      [info.title, 70, DISPLAY, 500, theme.text, 80],
      [info.date, 64, DISPLAY, 600, theme.accent, 16],
      [info.time, 50, BODY, 400, theme.text, 70],
      [info.venue, 62, DISPLAY, 600, theme.text, 16],
      [info.address, 46, BODY, 400, theme.text, 0]
    ].filter(b => b[0]);

    let scale = 1, rows, height;
    do {
      height = 0;
      rows = blocks.map(([t, size, font, weight, color, gap]) => {
        const px = size * scale;
        g.font = `${weight} ${px}px ${font}`;
        const lines = wrap(g, t, 960);
        height += lines.length * px * 1.25 + gap * scale;
        return { lines, px, font, weight, color, gap: gap * scale };
      });
      scale -= .05;
    } while (height > 1330 && scale > .4);

    g.textAlign = 'center'; g.textBaseline = 'top';
    let y = 520 + Math.max(0, (1330 - height) / 2);
    for (const r of rows) {
      g.font = `${r.weight} ${r.px}px ${r.font}`; g.fillStyle = r.color;
      for (const line of r.lines) { g.fillText(line, W / 2, y); y += r.px * 1.25; }
      y += r.gap;
    }
    /* gem mark */
    g.fillStyle = theme.accent; g.beginPath();
    [[715, 310], [785, 310], [815, 345], [750, 420], [685, 345]].forEach(([x, py], i) => g[i ? 'lineTo' : 'moveTo'](x, py));
    g.fill();
    g.font = `400 36px ${BODY}`; g.fillText(info.brand, W / 2, 1980);
  }

  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  const toBlob = (c, type, q) => new Promise((ok, fail) =>
    c.toBlob(b => b ? ok(b) : fail(new Error('Export failed')), type, q));

  /* A one-page PDF containing the card as a JPEG — no external library needed. */
  async function pdfBlob(canvas) {
    const jpg = new Uint8Array(await (await toBlob(canvas, 'image/jpeg', .95)).arrayBuffer());
    const enc = new TextEncoder(), parts = [], offsets = [];
    let length = 0;
    const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); length += b.length; };
    const obj = (n, ...body) => { offsets[n] = length; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
    const content = 'q 360 0 0 504 0 0 cm /Im0 Do Q';
    add('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 360 504] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, '\nendstream');
    obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    const xref = length;
    add('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) add(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  return {
    draw,
    png: async (c, name) => save(await toBlob(c, 'image/png'), name + '.png'),
    pdf: async (c, name) => save(await pdfBlob(c), name + '.pdf'),
    save
  };
})();
