// The film behind the words: rain in depth, and the pictures that the rain prints. One WebGL canvas, no library.
import {PAINT, PICTURE, RAIN} from './shaders.js';
import {FIELDS, KIND, noise, PICTURES} from './pictures.js';

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isSmall = () => innerWidth < 821; // the same width as in film.css

const HINDI = 'अआइउएकखगघचछजझटठडढतथदधनपफबभमयरलवशषसह०१२३४५६७८९';
const RAIN_LETTERS = `${HINDI}{}<>/=+*;:#$&()[]01`;
const PICTURE_LETTERS = 'ABDEGHKMNPQRSUWXZ0235689#@%&$Babdeghkmnpqrsuwxyz{}[]<>=+*/?!;806';
const FONT = '"JetBrains Mono", "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif';
const GLYPH = 64, SHEET_COLUMNS = 16, SHEET_ROWS = 8;

const FLOAT = Float32Array.BYTES_PER_ELEMENT;
const RAIN_FIELDS = 8;
const TOUCHES = 8; // as many as the shader has room for
const NOWHERE = [-9999, -9999, -9998, -9998];
const LAMP_REACH = 130;
const SLOW_MS = 25, TOO_SLOW_MS = 60, LOWEST_SHARPNESS = .75;

const ease = (t) => t * t * (3 - 2 * t);

/** Every letter crisp in red and soft in green, so that rain which is near or far can be out of focus. */
const letterSheet = () => {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d', {willReadFrequently: true});
  const width = canvas.width = SHEET_COLUMNS * GLYPH, height = canvas.height = SHEET_ROWS * GLYPH;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = '#fff';
  const draw = (soft) => {
    const aside = soft ? 2 * width : 0; // only the shadow is wanted, so the letter itself stands outside
    pen.shadowColor = soft ? '#fff' : 'transparent';
    pen.shadowBlur = soft ? 13 : 0;
    pen.shadowOffsetX = aside;
    pen.clearRect(0, 0, width, height);
    [...RAIN_LETTERS, ...PICTURE_LETTERS].forEach((letter, i) => {
      pen.font = `700 ${i < HINDI.length ? 40 : 54}px ${FONT}`;
      pen.fillText(letter, (i % SHEET_COLUMNS + .5) * GLYPH - aside, (Math.floor(i / SHEET_COLUMNS) + .5) * GLYPH + 2);
    });
    return pen.getImageData(0, 0, width, height);
  };
  const sheet = draw(false), {data} = sheet, soft = draw(true).data;
  for (let i = 0; i < data.length; i += 4) [data[i], data[i + 1], data[i + 2], data[i + 3]] = [data[i + 3], soft[i + 3], 0, 255];
  return sheet;
};

const makeProgram = (gl, vertexSource) => {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, PAINT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`shader: ${gl.getAttachedShaders(program).map((shader) => gl.getShaderInfoLog(shader)).join(' ')}`);
  }
  const uniforms = {}, fields = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(program, i).name.replace('[0]', '');
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES); i++) {
    const {name} = gl.getActiveAttrib(program, i);
    fields[name] = gl.getAttribLocation(program, name);
  }
  return {program, uniforms, fields};
};

export class Film {
  still = still;
  clock = 0;          // seconds the film has run
  rainTime = 40;      // hurries when a picture changes, stands still when [flows] is false
  flows = true;
  asleep = false;     // out of sight
  pointer = [.5, .5]; // on the canvas, 0 to 1
  lamp = 0;           // 1: the rain burns brighter around the pointer
  words = [];         // where text stands: up to two [left, top, right, bottom]
  frameTime = 16;     // how long a frame takes here, in ms
  sharpness = Math.min(devicePixelRatio || 1, 2);

  #speed = 1; #rush = 0; #stopped = 0; #around = 0; #look = [0, 0]; #punched = -9; #shake = 0;
  #running = false; #last = 0;
  #pictures = {}; #now = null; #leaving = []; #touches = [];

  /** arms: how many the galaxy has, and how many of them burn. */
  constructor(canvas, face, arms = [4, 4]) {
    this.gl = canvas.getContext('webgl', {antialias: false, powerPreference: 'high-performance'});
    if (!this.gl) throw new Error('no WebGL');
    Object.assign(this, {canvas, face, arms});
    this.#setUp();
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.asleep = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.asleep = false; this.#setUp(); this.place(this.layout); });
    document.addEventListener('visibilitychange', () => this.wake());
  }

  #setUp() {
    const {gl} = this;
    this.rain = {...makeProgram(gl, RAIN), buffer: gl.createBuffer(), behind: 0, front: 0};
    this.print = makeProgram(gl, PICTURE);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letterSheet());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(8 / 255, 10 / 255, 16 / 255, 1);
  }

  /** width, height: of the canvas; at: where the picture stands; stage: how big it may be; size: how high a letter is; room: see PICTURES. */
  place(layout) {
    Object.assign(this, layout, {layout, goal: layout.at, distance: 1.3 * layout.height});
    this.#sharpen();
    for (const {buffer} of Object.values(this.#pictures)) this.gl.deleteBuffer(buffer);
    this.#pictures = {};
    this.#leaving = [];
    this.#makeRain();
    const showing = this.#now?.name;
    this.#now = null;
    if (showing) this.show(showing, {atOnce: true});
    this.wake();
  }

  #sharpen() {
    this.canvas.width = this.width * this.sharpness;
    this.canvas.height = this.height * this.sharpness;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  #makeRain() {
    const {gl, rain, width, height, at, distance} = this, behind = [], front = [];
    const columns = Math.round(width / (isSmall() ? 5.4 : 8.6)), letter = isSmall() ? 13 : 17;
    for (let i = 0; i < columns; i++) {
      const layer = noise(i, 1);
      const z = height * (layer < .7 ? 1.45 * noise(i, 2) - 1.7 : layer < .9 ? .45 * noise(i, 3) - .25 : .5 * noise(i, 4) + .26);
      const zoom = distance / (distance - z);
      const x = ((1.32 * noise(i, 5) - .16) * width - at[0]) / zoom, top = (-.12 * height - at[1]) / zoom;
      const seed = noise(i, 6), speed = 9 + 15 * noise(i, 8), hue = noise(i, 9);
      for (let row = 0; row < height * 1.24 / zoom / letter; row++) {
        (z > 0 ? front : behind).push(x, top + row * letter, z, letter, seed, row, speed, hue);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, rain.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(behind.concat(front)), gl.STATIC_DRAW);
    rain.behind = behind.length / RAIN_FIELDS;
    rain.front = front.length / RAIN_FIELDS;
  }

  /** Makes a picture before it is needed. */
  prepare(name) {
    return this.#pictures[name] ??= (() => {
      const {gl} = this, letters = new Float32Array(PICTURES[name]({...this.layout, face: this.face, arms: this.arms[0]}));
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, letters, gl.STATIC_DRAW);
      return {name, buffer, letters, count: letters.length / FIELDS};
    })();
  }

  /** The rain prints [name]. after: the seconds that the old picture stays below the new one. */
  show(name, {atOnce = false, after = 0} = {}) {
    if (this.#now?.name === name) return;
    const picture = this.prepare(name);
    if (this.#now && !this.still) this.#leaving.push({...this.#now, left: this.clock + after});
    this.#now = {...picture, born: atOnce || this.still ? -99 : this.clock};
    this.#touches = [];
    if (!atOnce && !this.still) this.#rush = after ? .35 : 1;
    this.wake();
  }

  stop(stops) {
    this.flows = !stops || this.still;
    this.#stopped = this.clock;
  }

  /** Breaks the letters around a place and returns how many there were; -1 for a picture that turns, which can't be counted. */
  touch(x, y, reach, refused = false) {
    if (!this.#now) return 0;
    const [dx, dy] = [x - this.at[0], y - this.at[1]], {letters} = this.#now;
    let count = 0;
    for (let i = 0; i < letters.length; i += FIELDS) {
      if (letters[i + FIELDS - 1] < 1 && (letters[i] - dx) ** 2 + (letters[i + 1] - dy) ** 2 < reach * reach) count++;
    }
    if ([KIND.BALL, KIND.ARM, KIND.CORE].includes(letters[FIELDS - 1])) count = -1;
    if (count) {
      this.#touches = [...this.#touches, [dx, dy, this.clock, refused ? -reach : reach]].slice(-TOUCHES);
      this.wake();
    }
    return count;
  }

  punch(strength = 1) {
    if (this.still) return;
    this.#punched = this.clock;
    this.#shake = 9 * strength;
  }

  wake() {
    if (this.#running || this.asleep || !this.layout) return;
    this.#running = true;
    this.#last = 0;
    requestAnimationFrame((now) => this.#frame(now));
  }

  #frame(now) {
    if (document.hidden || this.asleep) { this.#running = false; return; }
    const passed = this.#last ? now - this.#last : 16, dt = Math.min(.05, passed / 1000);
    const towards = (from, to, rate) => from + (to - from) * Math.min(1, dt * rate);
    this.#last = now;
    this.clock += dt;
    this.#keepUp(passed);
    this.at = this.still ? this.goal : this.at.map((v, i) => towards(v, this.goal[i], 5));
    this.#speed = towards(this.#speed, +this.flows, this.flows ? 5 : 2.6);
    if (!this.flows && this.#speed < .004) this.#speed = 0;
    this.#rush = Math.max(0, this.#rush - dt / 1.25);
    this.#shake *= Math.exp(-dt * 9);
    if (!this.still) this.rainTime += dt * this.#speed * (1 + 3.4 * ease(this.#rush));

    // The camera breathes, leans to the pointer, and walks around the picture while time stands still.
    this.#around = towards(this.#around, +!this.flows, 1.2);
    const [x, y] = this.pointer, walk = this.#around * .42 * Math.sin((this.clock - this.#stopped) * .38);
    const look = this.still ? [0, 0] : [(x - .5) * .2 + .07 * Math.sin(this.clock * .31) + walk, (.5 - y) * .1 + .03 * Math.sin(this.clock * .43)];
    this.#look = this.#look.map((v, i) => towards(v, look[i], 3.2));

    this.#draw();
    const settled = this.clock > 1.2 && !this.#touches.some(([, , when]) => this.clock - when < 3);
    if (this.still && settled) { this.#running = false; return; }
    requestAnimationFrame((next) => this.#frame(next));
  }

  /** A slow machine gets fewer pixels; if that doesn't help, the film stands still. */
  #keepUp(passed) {
    if (passed > 400 || this.still) return;
    this.frameTime += (passed - this.frameTime) * .03;
    if (this.clock < 2 || this.frameTime < SLOW_MS) return;
    if (this.sharpness > LOWEST_SHARPNESS) {
      this.sharpness = Math.max(LOWEST_SHARPNESS, this.sharpness * .75);
      this.frameTime = 16;
      this.#sharpen();
    } else if (this.frameTime > TOO_SLOW_MS) this.still = true;
  }

  #draw() {
    const {gl, clock, print: {uniforms}} = this;
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.#drawRain(0, this.rain.behind);

    this.#leaving = this.#leaving.filter(({left}) => clock - left < 1);
    this.#use(this.print);
    gl.uniform1f(uniforms.punch, 1 + .16 * Math.exp(-(clock - this.#punched) * 9));
    gl.uniform2f(uniforms.arms, ...this.arms);
    gl.uniform4fv(uniforms.hits, Array.from({length: TOUCHES}, (_, i) => this.#touches[i] ?? [0, 0, -99, 1]).flat());
    for (const {buffer, count, born, left} of [...this.#leaving, this.#now].filter(Boolean)) {
      gl.uniform1f(uniforms.age, clock - born);
      gl.uniform1f(uniforms.leaving, left === undefined ? -1 : clock - left);
      this.#points(this.print, buffer, FIELDS, 0, count);
    }

    this.#drawRain(this.rain.behind, this.rain.front);
  }

  #drawRain(from, count) {
    const {gl, rain} = this;
    if (!count) return;
    this.#use(rain);
    gl.uniform1f(rain.uniforms.dolly, this.height * .62 * Math.sin(ease(this.#rush) * Math.PI));
    this.#points(rain, rain.buffer, RAIN_FIELDS, from, count);
  }

  #use({program, uniforms}) {
    const {gl, clock, width, height, pointer} = this, [one = NOWHERE, two = NOWHERE] = this.words;
    gl.useProgram(program);
    gl.uniform2f(uniforms.screen, width, height);
    gl.uniform2f(uniforms.centre, ...this.at);
    gl.uniform2f(uniforms.shake, Math.sin(clock * 91) * this.#shake, Math.cos(clock * 73) * this.#shake);
    gl.uniform4f(uniforms.camera, ...this.#look, this.distance, this.sharpness);
    gl.uniform4fv(uniforms.words, [...one, ...two]);
    gl.uniform1f(uniforms.rainTime, this.rainTime);
    if (uniforms.clock) gl.uniform1f(uniforms.clock, clock);
    if (uniforms.lamp) gl.uniform4f(uniforms.lamp, pointer[0] * width, pointer[1] * height, LAMP_REACH, this.lamp);
  }

  /** Every field is a vec4, in the order in which the shader names them. */
  #points({fields}, buffer, size, from, count) {
    const {gl} = this, names = ['place', 'drop', 'tint', 'cell'].filter((name) => name in fields);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    names.forEach((name, i) => {
      gl.enableVertexAttribArray(fields[name]);
      gl.vertexAttribPointer(fields[name], 4, gl.FLOAT, false, size * FLOAT, i * 4 * FLOAT);
    });
    gl.drawArrays(gl.POINTS, from, count);
    for (const name of names) gl.disableVertexAttribArray(fields[name]);
  }

  /** Where the galaxy's arm number [n] ends on the canvas, for its name. The same sums as in the shader. */
  armAt(n) {
    const way = .8, reach = this.stage * .62 * (.17 + .83 * way), angle = n * 2 * Math.PI / this.arms[0] - way * 2.7 + this.rainTime * .11;
    const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach * .46, z = Math.sin(angle) * reach * .89, zoom = this.distance / (this.distance - z);
    return [this.at[0] + (x * .955 - y * .295) * zoom, this.at[1] + (x * .295 + y * .955) * zoom];
  }
}
