/* WHOLE-WEBSITE ANIMATION (by code). Used when there is no site-video.mp4 and no site-photo.jpg,
   or when "type" is "animation" in index.html. Change the drawing below as you like. */
window.siteAnimation = function (canvas, color, still) {
  const g = canvas.getContext('2d');
  const petals = Array.from({ length: 45 }, () => ({
    x: Math.random(), y: Math.random(), size: 4 + Math.random() * 9,
    speed: 0.015 + Math.random() * 0.03, turn: Math.random() * 6
  }));
  function frame(time) {
    const t = time / 1000, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    g.clearRect(0, 0, w, h);
    g.fillStyle = color;
    for (const p of petals) {
      const y = ((p.y + t * p.speed) % 1.1) * h - 0.05 * h;
      const x = p.x * w + Math.sin(t * 0.7 + p.turn) * 30;
      g.save(); g.translate(x, y); g.rotate(t * 0.6 + p.turn);
      g.globalAlpha = 0.55;
      g.beginPath(); g.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    if (!still) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};
