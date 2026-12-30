// The pictures of the film, as grids of letters. A picture is a list of numbers, 12 for each letter:
// x, y, z, size | tone, coolness, redness, reach | column seed, row from 0 to 1, letter, kind.

export const FIELDS = 12;
export const KIND = {FLAT: 0, BALL: 1, ARM: 2, CORE: 3, BLINK: 4};
const LETTER_WIDTH = .6; // of its height, as in JetBrains Mono
const LETTERS = 64;

const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const ease = (t) => t * t * (3 - 2 * t);
/** The same "random" number for the same place, every time. */
export const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

const mix = (a, b, t) => a + (b - a) * t;
const cloud = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j);
  return mix(mix(noise(i, j), noise(i + 1, j), a), mix(noise(i, j + 1), noise(i + 1, j + 1), a), b);
};
const cloud3 = (x, y, z) => {
  const k = Math.floor(z), layer = (n) => cloud(x + n * 17.31, y - n * 9.73);
  return mix(layer(k), layer(k + 1), ease(z - k));
};
const wide = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.25;

/** [paint] gives each letter of the grid its tone, coolness, redness, depth and kind, or nothing. */
const flat = (width, height, size, paint) => {
  const out = [], step = size * LETTER_WIDTH, columns = Math.round(width / step), rows = Math.round(height / size);
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const look = paint((c + .5) / columns, (r + .5) / rows, c, r);
    if (!look) continue;
    const {tone, cool = 0, red = 0, z = 0, kind = KIND.FLAT} = look;
    out.push((c + .5) * step - width / 2, (r + .5) * size - height / 2, z, size, tone, cool, red, 0,
      noise(c, 7), (r + .5) / rows, noise(c + 3, r) * LETTERS | 0, kind);
  }
  return out;
};

/** Letters on a ball, in rows like lines of latitude. */
const ball = (radius, size, kind, tone) => {
  const out = [], rows = Math.round(Math.PI * radius / size);
  for (let r = 0; r < rows; r++) {
    const up = ((r + .5) / rows - .5) * Math.PI;
    const around = Math.max(1, Math.round(2 * Math.PI * Math.cos(up) * radius / (size * LETTER_WIDTH)));
    for (let c = 0; c < around; c++) {
      const turn = c / around * 2 * Math.PI, x = Math.cos(up) * Math.sin(turn), y = Math.sin(up), z = Math.cos(up) * Math.cos(turn);
      out.push(x * radius, y * radius, z * radius, size, tone(x, y, z), 0, 0, 0,
        noise(Math.round(x * radius / size), 5), (y + 1) / 2, noise(c, r) * LETTERS | 0, kind);
    }
  }
  return out;
};

/** Draws once on a hidden canvas; returns the colour at a place, each part from 0 to 1. */
const drawing = (width, height, draw) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const pen = canvas.getContext('2d', {willReadFrequently: true});
  draw(pen, canvas.width, canvas.height);
  const {data} = pen.getImageData(0, 0, canvas.width, canvas.height);
  return (u, v) => {
    const i = (Math.min(canvas.height - 1, v * canvas.height | 0) * canvas.width + Math.min(canvas.width - 1, u * canvas.width | 0)) * 4;
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
  };
};

/** The face, from a picture whose red is the tone and whose green is the coolness. [human]: without the agents' teal. */
const portrait = (stage, size, face, human) => {
  const columns = Math.round(stage / (size * LETTER_WIDTH)), rows = Math.round(stage / size);
  const at = drawing(columns, rows, (pen) => { pen.imageSmoothingQuality = 'high'; pen.drawImage(face, 0, 0, columns, rows); });
  return flat(stage, stage, size, (u, v, c, r) => {
    const [tone, cool] = at(u, v);
    const fraying = clamp((v - .84) / .16) * 1.05 + clamp((u - .88) / .12) * .95;
    if (tone < .07 || noise(c * 1.3, r * 2.1) < fraying) return null;
    const out = ((u - .45) / .4) ** 2 + ((v - .46) / .56) ** 2;
    return {
      tone: human ? tone * (1 - .25 * cool) : tone,
      cool: human ? cool * .12 : cool,
      z: stage * (.3 * Math.sqrt(Math.max(0, 1 - out)) - .2 + .02 * tone),
    };
  });
};

/** Big solid letters with two darker layers behind them, for depth. */
const solid = (width, height, size, depth, paint) => [2, 1, 0].flatMap((layer) =>
  flat(width, height, size, (u, v) => { const look = paint(u, v); return look && {...look, tone: look.tone * [1, .45, .23][layer], z: -layer * depth}; }));

/** A video call on a phone: first only the plan, in lines and dots, later the finished thing. */
const phone = (height, size, planned) => {
  const width = height * .5;
  const at = drawing(width * 2, height * 2, (pen, canvasWidth) => {
    const unit = canvasWidth / 100;
    const ink = (tone, cool = 0, red = 0) => `rgb(${tone * 255},${cool * 255},${red * 255})`;
    const box = (x, y, w, h, round) => { pen.beginPath(); pen.roundRect(x * unit, y * unit, w * unit, h * unit, round * unit); };
    const dot = (x, y, r) => { pen.beginPath(); pen.arc(x * unit, y * unit, r * unit, 0, 7); };
    const trace = () => planned ? pen.stroke() : pen.fill();
    const person = (x, y, scale, tone, cool) => {
      pen.fillStyle = pen.strokeStyle = ink(tone, cool);
      dot(x, y, 11 * scale); trace();
      pen.beginPath(); pen.ellipse(x * unit, (y + 32 * scale) * unit, 22 * scale * unit, 18 * scale * unit, 0, Math.PI, 0); pen.closePath(); trace();
    };
    const screenWith = (x, y, w, h, tone, cool, draw) => {
      box(x, y, w, h, 6);
      if (planned) { pen.strokeStyle = ink(.4); pen.stroke(); draw(); return; }
      pen.fillStyle = ink(tone, cool); pen.fill();
      pen.save(); pen.clip(); draw(); pen.restore();
    };
    pen.lineWidth = (planned ? 1.7 : 2.6) * unit;
    pen.strokeStyle = ink(planned ? .5 : .85);
    box(3, 3, 94, 194, 15); pen.stroke();
    screenWith(10, 14, 80, 82, .2, 0, () => person(50, 45, planned ? 1.05 : 1.25, planned ? .48 : .72, 0));
    screenWith(10, 100, 80, 60, .26, 1, () => person(50, 123, planned ? .8 : .95, planned ? .48 : .62, planned ? 0 : 1));
    for (const x of [28, 50, 72]) {
      pen.fillStyle = pen.strokeStyle = planned ? ink(.48) : x === 50 ? ink(.8, 0, 1) : ink(.42, 1);
      dot(x, 178, 8); trace();
    }
  });
  return flat(width, height, size, (u, v, c, r) => {
    const [tone, cool, red] = at(u, v), bend = ((u - .5) * 2) ** 2;
    if (tone > .1) return {tone, cool, red, z: -height * .033 * bend};
    const grid = planned && c % 6 === 3 && r % 4 === 2 && u > .05 && u < .95 && v > .03 && v < .97;
    return grid ? {tone: .2} : null;
  });
};

const CRATERS = Array.from({length: 80}, (_, i) => {
  const up = Math.asin(noise(i, 1) * 1.8 - .9), turn = noise(i, 2) * 2 * Math.PI;
  return [Math.cos(up) * Math.sin(turn), Math.sin(up), Math.cos(up) * Math.cos(turn), .035 + .13 * noise(i, 3) ** 2.4];
});
const moonTone = (x, y, z) => {
  const sea = ease(clamp((cloud3(x * 1.7 + 4, y * 1.7 + 2, z * 1.7 + 6) * .66 + cloud3(x * 4.6, y * 4.6, z * 4.6 + 3) * .34 - .47) / .13));
  let tone = .66 + .3 * (cloud3(x * 11, y * 11, z * 11 + 9) - .5) - .37 * sea;
  for (const [cx, cy, cz, radius] of CRATERS) {
    const out = Math.acos(clamp(x * cx + y * cy + z * cz, -1, 1)) / radius;
    if (out < 1.3) tone += out < .82 ? -.13 : out < 1.08 ? .26 : .08;
  }
  return clamp(tone, .12, 1.1);
};

/** stage: how big the picture may be; size: how high a letter is; room: free height on a phone; arms: how many the galaxy has. */
export const PICTURES = {
  face: ({stage, size, face}) => portrait(stage, size, face, false),
  human: ({stage, size, face}) => portrait(stage * 1.2, size * 1.12, face, true),
  moon: ({stage, size}) => ball(stage * .4, size * 1.06, KIND.BALL, moonTone),
  plan: ({stage, size, room}) => phone(Math.min(stage * .9, room), size, true),
  built: ({stage, size, room}) => phone(Math.min(stage * .9, room), size, false),

  galaxy: ({stage, size, arms}) => {
    const out = [], count = Math.round(Math.min(14000, stage * stage * .019 * (7.2 / size) ** 1.5));
    for (let i = 0; i < count; i++) {
      out.push(i % arms, Math.random(), wide(), size * (.8 + Math.random() * .9), .32 + Math.random() ** 2 * .68, 1, wide() * .5, stage * .62,
        Math.random(), Math.random() * .6, Math.random() * LETTERS | 0, KIND.ARM);
    }
    return out.concat(ball(stage * .118, size, KIND.CORE, (x, y, z) => .55 + .45 * cloud(x * 4 + 9, y * 4 + z * 3)));
  },

  no: ({stage, size}) => {
    const width = stage * 1.12, height = stage * .62;
    const at = drawing(width, height, (pen) => {
      pen.fillStyle = '#f00'; pen.textAlign = 'center'; pen.font = `800 ${height * 1.22}px "JetBrains Mono"`; pen.letterSpacing = `${-height * .05}px`;
      pen.fillText('NO', width / 2 - height * .02, height * .95);
    });
    return solid(width, height, size * 1.25, stage * .08, (u, v) => at(u, v)[0] > .5 ? {tone: .95, red: 1} : null);
  },

  prompt: ({stage, size}) => {
    const width = stage * .86, height = stage * .58;
    const at = drawing(width, height, (pen) => {
      pen.lineWidth = height * .17; pen.strokeStyle = '#ff0';
      pen.beginPath(); pen.moveTo(width * .1, height * .12); pen.lineTo(width * .4, height * .5); pen.lineTo(width * .1, height * .88); pen.stroke();
      pen.fillStyle = '#f00'; pen.fillRect(width * .52, height * .74, width * .4, height * .17);
    });
    return solid(width, height, size * 1.15, stage * .05, (u, v) => {
      const [tone, cool] = at(u, v);
      return tone > .5 ? {tone: .66, cool: cool > .5 ? 1 : 0, kind: u > .47 ? KIND.BLINK : KIND.FLAT} : null;
    });
  },

  /** A wall of books, and the one that has the answer, pulled out a little. */
  shelf: ({stage, size}) => {
    const width = stage * 1.06, height = stage * .84, shelves = 3, found = {shelf: 1, book: 6};
    const isFound = (shelf, book) => shelf === found.shelf && book === found.book;
    const at = drawing(width, height, (pen, w, h) => {
      const floor = h / shelves;
      for (let shelf = 0; shelf < shelves; shelf++) {
        const board = floor * (shelf + 1);
        for (let x = 0, book = 0; x < w; book++) {
          const thick = w * (.042 + .034 * noise(book, shelf)), tall = floor * (.62 + .27 * noise(book, shelf + 9)) * (isFound(shelf, book) ? 1.06 : 1);
          const paint = isFound(shelf, book) ? (tone) => `rgb(${tone * 1.35}, 0, 0)` : (tone) => `rgb(${tone}, 255, 0)`;
          const tone = 62 + 62 * noise(book, shelf + 3), top = board - floor * .045 - tall, gap = w * .0045;
          pen.fillStyle = paint(tone);
          pen.fillRect(x + gap, top, thick - 2 * gap, tall);
          pen.fillStyle = paint(tone * 1.75);
          for (const band of [.12, .2, .82]) pen.fillRect(x + gap, top + tall * band, thick - 2 * gap, floor * .022); // the back of the book
          x += thick;
        }
        pen.fillStyle = 'rgb(58, 255, 0)';
        pen.fillRect(0, board - floor * .035, w, floor * .035);
      }
    });
    return flat(width, height, size, (u, v, c, r) => {
      const [tone, cool] = at(u, v), fraying = clamp((.1 - u) / .1) + clamp((u - .92) / .08);
      if (tone < .1 || noise(c * 1.3, r * 2.1) < fraying) return null;
      return {tone, cool, z: cool ? -stage * .03 : stage * .1};
    });
  },
};
