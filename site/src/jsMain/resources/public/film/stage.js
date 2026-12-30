// Puts the film on a page: waits for the letters, keeps it the right size, and lets the pointer and the finger in.
import {Film, isSmall, still} from './film.js';

const ADDRESS_BAR = 140; // a phone's address bar comes and goes; that is no new size
const FINGER_STEP = 26;
const STILL_CHECK_MS = 300; // a still film has no frames to follow
const NOT_THE_PICTURE = 'a, button, input, .buddy';

/** Where the picture stands in a scene, and how big it is. */
const layoutFor = (width, height) => {
  if (isSmall()) {
    const stage = Math.min(width * 1.14, height * .56);
    return {at: [width * .5, height * .425], stage, size: Math.max(3.9, stage / 104)};
  }
  const stage = Math.min(height * .98, width * .6);
  return {at: [width * .5 + Math.min(width * .232, 372), height * .485], stage, size: Math.max(5.6, stage / 122)};
};

/**
 * Starts the film for [scene]; null where it can't run, and the page is then "plain".
 * face: the portrait's address, if it is needed. arms: see Film. fit: changes the layout to what the words leave free.
 */
export const startFilm = async (canvas, scene, {face, arms, fit = (layout) => layout} = {}) => {
  try {
    const portrait = face && Object.assign(new Image(), {src: face});
    await Promise.all([portrait?.decode(), ...[700, 800].map((weight) => document.fonts.load(`${weight} 40px "JetBrains Mono"`))]);
    const film = new Film(canvas, portrait, arms);
    let width, height;
    const place = () => {
      [width, height] = [innerWidth, innerHeight];
      film.place(fit({width: canvas.clientWidth, height: canvas.clientHeight, room: Infinity, ...layoutFor(canvas.clientWidth, scene.clientHeight)}));
    };
    place();
    addEventListener('resize', () => {
      if (innerWidth !== width || (!isSmall() && Math.abs(innerHeight - height) > ADDRESS_BAR)) place();
    });
    new IntersectionObserver(([{isIntersecting}]) => { film.asleep = !isIntersecting; film.wake(); }).observe(canvas);
    return film;
  } catch (error) {
    console.warn('The film can’t run here:', error.message);
    document.documentElement.classList.add('plain');
    return null;
  }
};

/** The rain follows the pointer over [area], and a touch breaks the picture: [onBreak] gets the place and the number of letters. */
export const letTouch = (film, area, onBreak = () => {}) => {
  let last = null;
  const touch = ({clientX: x, clientY: y, target}) => {
    if (target.closest(NOT_THE_PICTURE) || (last && Math.hypot(x - last[0], y - last[1]) < FINGER_STEP)) return;
    last = [x, y];
    const box = film.canvas.getBoundingClientRect();
    const letters = film.touch(x - box.left, y - box.top, film.stage * (isSmall() ? .085 : .075));
    if (letters) onBreak(x, y, letters);
  };
  area.addEventListener('pointermove', (event) => {
    const box = film.canvas.getBoundingClientRect();
    film.pointer = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
    film.lamp = event.pointerType === 'mouse' ? 1 : 0;
    if (event.buttons) touch(event);
  });
  area.addEventListener('pointerdown', (event) => { last = null; touch(event); });
  area.addEventListener('touchmove', (event) => { if (event.touches[0]) touch(event.touches[0]); }, {passive: true});
};

/** Names at the ends of the galaxy's arms; a name hides while it would stand on text ([taken]: rectangles). */
export const nameArms = (film, names, isShown, taken) => {
  const layer = document.createElement('div');
  layer.className = 'arms';
  layer.setAttribute('aria-hidden', 'true');
  const labels = names.map((name, i) => {
    const label = document.createElement('b');
    label.textContent = name;
    if (i >= film.arms[1]) label.className = 'dim';
    layer.append(label);
    return label;
  });
  film.canvas.after(layer);
  const follow = () => {
    const shown = isShown(), boxes = shown ? [...film.words, ...taken()] : [];
    labels.forEach((label, i) => {
      if (!shown) { label.classList.remove('on'); return; }
      const [endX, endY] = film.armAt(i), width = label.offsetWidth, height = label.offsetHeight, x = endX - width / 2, y = endY - height / 2;
      const free = boxes.every(([left, top, right, bottom]) => x > right + 10 || x + width < left - 10 || y > bottom + 6 || y + height < top - 6);
      label.style.transform = `translate(${x}px, ${y}px)`;
      label.classList.toggle('on', free && x > 8 && x + width < film.width - 8 && y > 70);
    });
    if (still) setTimeout(follow, STILL_CHECK_MS);
    else requestAnimationFrame(follow);
  };
  follow();
};
