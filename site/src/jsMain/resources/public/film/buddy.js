// Buddy, the figure from the app, drawn from squares; how Buddy moves, and how Buddy talks.
import {still} from './film.js';

const COLOURS = {A: '#F5A623', a: '#A86F12', D: '#0A0C15', T: '#00D4B4', k: '#3A3F55', s: '#2A2E42', g: '#6B7280'};
const HEAD = [
  '......AAAAAA......', '....AAAAAAAAAA....', '...AAAAAAAAAAAA...', '...AADDDDDDDDAA...', '...ADDDDDDDDDDA...',
  '...ADDDDDDDDDDA...', '...ADDDDDDDDDDA...', '...ADDDDDDDDDDA...', '...AADDDDDDDDAA...', '....aAAAAAAAAa....',
];
const BODY = ['....kkkkkkkkkk....', '....kTkkkkkkkk....', '....kkTkkAAAkk....', '....kTkkkkkkkk....', '....ssssssssss....'];
const MARGIN = 3; // squares around the figure, for a raised arm and a hop
const LETTER_MS = 17, REST_MS = {'.': 190, '?': 190, '!': 190, ',': 90};

export const pause = (ms) => new Promise((done) => setTimeout(done, ms));

export class Buddy {
  talks = false; walks = false; waves = false; happy = false;
  onSay = null; // called when the words have changed, and with them the size of the text

  #pen; #eyes = [0, 0]; #blinked = 0; #drawn = ''; #sentence = 0;

  constructor(canvas) {
    this.canvas = canvas;
    this.#pen = canvas.getContext('2d');
    addEventListener('pointermove', ({clientX, clientY}) => {
      const box = canvas.getBoundingClientRect();
      const side = (distance) => Math.sign(Math.round(distance / 160));
      this.#eyes = [side(clientX - box.x - box.width / 2), side(clientY - box.y - box.height / 3)];
    });
    const live = (now) => { this.#draw(now); requestAnimationFrame(live); };
    requestAnimationFrame(live);
  }

  #draw(now) {
    if (now > this.#blinked + 160 && Math.random() < .004) this.#blinked = now;
    const beat = Math.floor(now / 110) % 2, closed = now < this.#blinked + 140, mouth = this.talks && beat, step = this.walks ? beat : 0;
    const breath = !this.walks && !still && Math.floor(now / 900) % 2 ? 1 : 0;
    const look = [closed, mouth, step, breath, this.#eyes, this.happy, this.waves, this.walks].join();
    if (look === this.#drawn) return;
    this.#drawn = look;

    const pen = this.#pen, lift = -step, head = this.walks ? lift : breath;
    const dot = (x, y, width, height, colour) => { pen.fillStyle = COLOURS[colour]; pen.fillRect(x + MARGIN, y + MARGIN, width, height); };
    const rows = (picture, top) => picture.forEach((row, y) => [...row].forEach((colour, x) => { if (colour in COLOURS) dot(x, top + y, 1, 1, colour); }));
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    rows(HEAD, head);
    rows(BODY, 10 + lift);

    const [dx, dy] = this.#eyes, top = 5 + dy + head;
    for (const eye of [6 + dx, 11 + dx]) {
      if (this.happy) [[-1, 1], [0, 0], [1, 1]].forEach(([x, y]) => dot(eye + x, top + y, 1, 1, 'T'));
      else if (closed) dot(eye === 6 + dx ? eye - 1 : eye, top + 1, 2, 1, 'T');
      else dot(eye, top, 1, 2, 'T');
    }
    if (mouth) dot(8, 8 + head, 2, 1, 'T');

    dot(2, 10 + lift, 2, 1, 'k');
    dot(2, 11 + lift, 1, 2, 'k');
    if (this.waves) {
      [[14, 10], [15, 9], [16, 8]].forEach(([x, y]) => dot(x, y + lift, 1, 1, 'k'));
      dot(17, 7 + lift, 1, 1, 'A');
    } else {
      dot(14, 10 + lift, 2, 1, 'k');
      dot(15, 11 + lift, 1, 2, 'k');
    }
    dot(5, 15, 2, this.walks && step ? 1 : 2, 'g');
    dot(11, 15, 2, this.walks && !step ? 1 : 2, 'g');
  }

  hop() {
    if (!still) this.canvas.animate([{translate: '0 0'}, {translate: '0 -16px'}, {translate: '0 0'}], {duration: 320, easing: 'cubic-bezier(.3, 0, .5, 1)'});
  }

  /** Walks in from the left edge. */
  async arrive() {
    if (still) return;
    this.walks = true;
    await this.canvas.animate([{translate: '-260px 0'}, {translate: '0 0'}], {duration: 1100, fill: 'backwards'}).finished;
    this.walks = false;
  }

  wave(ms = 1800) {
    this.waves = true;
    setTimeout(() => { this.waves = false; }, ms);
  }

  /** Puts [text] into [line], unseen: it takes its place now, so nothing jumps when Buddy says it. */
  hold(text, line) {
    const typed = document.createTextNode(''), rest = document.createElement('span');
    rest.textContent = text;
    line.replaceChildren(typed, rest);
    this.onSay?.();
    return [typed, rest];
  }

  /** Types [text] into [line]; false when a newer sentence cut it off. */
  async say(text, line) {
    const sentence = ++this.#sentence, [typed, rest] = this.hold(text, line);
    if (still) {
      typed.data = text;
      rest.remove();
      return true;
    }
    this.talks = true;
    for (let i = 1; i <= text.length; i++) {
      if (this.#sentence !== sentence) return false;
      typed.data = text.slice(0, i);
      rest.textContent = text.slice(i);
      await pause((i < text.length && REST_MS[text[i - 1]]) || LETTER_MS);
    }
    this.talks = false;
    return true;
  }
}

const NOISE = '<>/{}[]=+*#%&$01?;:';
const decoding = new WeakMap();

/** A heading comes out of the rain: random letters first, then the words, from the left. [html]: its new words. */
export const decode = async (heading, html) => {
  if (html) heading.innerHTML = html;
  if (still) return;
  const run = (decoding.get(heading) ?? 0) + 1;
  decoding.set(heading, run);
  const texts = [], walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push([walker.currentNode, walker.currentNode.data]);
  const length = texts.reduce((sum, [, text]) => sum + text.length, 0), steps = 22;
  heading.setAttribute('aria-label', texts.map(([, text]) => text).join(' '));
  for (let step = 0; step <= steps; step++) {
    if (decoding.get(heading) !== run) return;
    let i = 0;
    for (const [node, text] of texts) {
      node.data = [...text].map((letter) => {
        const done = step === steps || i / length < step / 16 - .3;
        i++;
        return done || letter === ' ' ? letter : NOISE[Math.floor(Math.random() * NOISE.length)];
      }).join('');
    }
    await pause(26);
  }
};
