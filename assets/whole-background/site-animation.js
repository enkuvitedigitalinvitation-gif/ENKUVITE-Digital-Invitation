/* RED WEDDING FLOWERS floating over your background photo or video. */
window.siteAnimation = function (canvas, color, still) {
  const g = canvas.getContext('2d');
  const REDS = [['#ff5a6e', '#b00020'], ['#e8283f', '#7a0014'], ['#ff8a94', '#c4122f']];

  function sprite(draw) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'); x.translate(48, 48); draw(x); return c;
  }
  function petal(x, len, wide, tones) {
    const shade = x.createLinearGradient(0, 0, 0, -len);
    shade.addColorStop(0, tones[1]); shade.addColorStop(1, tones[0]);
    x.fillStyle = shade; x.beginPath(); x.moveTo(0, 0);
    x.bezierCurveTo(-wide, -len * .3, -wide * .8, -len * 1.1, 0, -len * .88);
    x.bezierCurveTo(wide * .8, -len * 1.1, wide, -len * .3, 0, 0);
    x.fill();
  }
  const roses = REDS.map(t => sprite(x => {
    [[44, 30, 6, 0], [32, 23, 5, .6], [21, 16, 4, .2]].forEach(([len, wide, n, turn], layer) => {
      for (let i = 0; i < n; i++) {
        x.save(); x.rotate(turn + i * Math.PI * 2 / n);
        x.shadowColor = '#0007'; x.shadowBlur = 5;
        petal(x, len, wide, layer === 1 ? [t[1], t[0]] : t); x.restore();
      }
    });
    x.strokeStyle = '#ffc2c8'; x.lineWidth = 1.6; x.beginPath();
    for (let a = 0; a < 11; a += .25) x.lineTo(Math.cos(a) * a * .9, Math.sin(a) * a * .9);
    x.stroke();
  }));
  const petals = REDS.map(t => sprite(x => { x.translate(0, 34); petal(x, 70, 36, t); }));

  let items = [], w = 0, h = 0;
  function scatter() {
    /* one flower per grid cell, so they are spread evenly over the whole screen */
    const cols = Math.max(4, Math.round(w / 130)), rows = Math.max(7, Math.round(h / 130));
    items = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const rose = (r * 3 + c) % 4 === 0;
      items.push({
        x: (c + .15 + Math.random() * .7) / cols, y: (r + .15 + Math.random() * .7) / rows,
        size: rose ? 30 + Math.random() * 28 : 12 + Math.random() * 18,
        img: (rose ? roses : petals)[(r + c) % 3], rose,
        speed: .012 + Math.random() * .025, phase: Math.random() * 6
      });
    }
  }
  function frame(time) {
    const t = still ? 0 : time / 1000;
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      w = canvas.clientWidth; h = canvas.clientHeight;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * d; canvas.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      scatter();
    }
    g.clearRect(0, 0, w, h);
    for (const p of items) {
      const y = ((p.y + t * p.speed) % 1) * (h + 120) - 60;
      g.save();
      g.translate(p.x * w + Math.sin(t * .6 + p.phase) * 24, y);
      g.rotate(p.phase + t * (p.rose ? .12 : .5));
      if (!p.rose) g.scale(1, .45 + .55 * Math.abs(Math.sin(t * .9 + p.phase)));
      g.globalAlpha = .88;
      g.drawImage(p.img, -p.size / 2, -p.size / 2, p.size, p.size);
      g.restore();
    }
    if (!still) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (still) addEventListener('resize', () => requestAnimationFrame(frame));
};
