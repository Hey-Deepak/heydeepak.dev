// The road on the map: letters from one question to the next, with light running along them.
import {still} from './film.js';

const LETTERS = 'अइउएकखगघचजटडतदनपबमयरलवसह{}<>/=+*01';
const SIZE = 13, STEP = 14, FRAME_MS = 70, LIGHT_EVERY = 60, LIGHT_LENGTH = 10, DIM = .4;

/** [stops] returns the road's stations as [x, y] on the canvas; it is asked again when the size changes. */
export const layRoad = (canvas, stops) => {
  const pen = canvas.getContext('2d');
  let letters = [], isSeen = false, last = 0;

  const lay = () => {
    const sharpness = Math.min(devicePixelRatio || 1, 2), places = stops();
    canvas.width = canvas.clientWidth * sharpness;
    canvas.height = canvas.clientHeight * sharpness;
    pen.scale(sharpness, sharpness);
    pen.font = `600 ${SIZE}px "JetBrains Mono", "Kohinoor Devanagari", "Noto Sans Devanagari", monospace`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    letters = places.slice(1).flatMap(([x1, y1], i) => {
      const [x0, y0] = places[i], half = (y1 - y0) / 2, count = Math.round(Math.hypot(x1 - x0, y1 - y0) / STEP);
      return Array.from({length: count}, (_, k) => { // a curve that leaves and arrives upright
        const t = k / count, u = 1 - t, near = u * u * (u + 3 * t), far = t * t * (t + 3 * u);
        return [near * x0 + far * x1, near * y0 + far * y1 + 3 * u * t * half * (u - t), LETTERS[Math.floor(Math.random() * LETTERS.length)]];
      });
    });
    draw(0);
  };
  const draw = (time) => {
    pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    letters.forEach(([x, y, letter], i) => {
      const behind = still ? LIGHT_EVERY : (time / 45 - i % LIGHT_EVERY + LIGHT_EVERY * 1000) % LIGHT_EVERY;
      const light = Math.exp(-behind / LIGHT_LENGTH);
      pen.fillStyle = behind < 1 ? '#DCFFF8' : `rgba(0, 212, 180, ${DIM + (1 - DIM) * light})`;
      pen.fillText(letter, x, y);
    });
  };
  const run = (time) => {
    if (!isSeen) return;
    if (time - last > FRAME_MS) { last = time; draw(time); }
    requestAnimationFrame(run);
  };
  new ResizeObserver(lay).observe(canvas);
  document.fonts.ready.then(lay);
  if (!still) new IntersectionObserver(([{isIntersecting}]) => { isSeen = isIntersecting; requestAnimationFrame(run); }).observe(canvas);
};
