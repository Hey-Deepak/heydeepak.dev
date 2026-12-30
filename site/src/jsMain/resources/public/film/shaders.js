// Every letter of the film is one point. These programs decide where it stands and how bright it burns.

const SHARED = `
precision highp float;
uniform vec2 screen;    // css px
uniform vec2 centre;    // what the camera looks at, css px
uniform vec2 shake;
uniform vec4 camera;    // turn, tilt, distance, pixels per css px
uniform vec4 words[2];  // where text stands: left, top, right, bottom
uniform vec4 lamp;      // the pointer: x, y, reach, strength
uniform float rainTime; // stops when time stops
uniform float clock;    // never stops
varying vec4 ink;       // colour, strength
varying vec4 glyph;     // column and row in the letter sheet, blur, paper behind the letter

const vec3 CREAM = vec3(.94, .925, .88), AMBER = vec3(.96, .65, .137), EMBER = vec3(.41, .227, .055);
const vec3 TEAL = vec3(0., .83, .706), DEEP = vec3(.016, .26, .306), ICE = vec3(.77, .965, .925);
const vec3 RED = vec3(1., .302, .416), DARK_RED = vec3(.36, .03, .09), SPARK = vec3(.86, 1., .97);

vec2 spot;   // where the letter lands on the screen, css px
float zoom;  // how much bigger it is than at the picture's distance; 0 = behind the camera

float chance(vec2 seed) { return fract(sin(dot(seed, vec2(12.9898, 78.233))) * 43758.5453); }

void project(vec3 p) {
  float a = camera.x, b = camera.y;
  vec3 q = vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a));
  q = vec3(q.x, q.y * cos(b) - q.z * sin(b), q.z * cos(b) + q.y * sin(b));
  float away = camera.z - q.z;
  zoom = away > camera.z * .14 ? camera.z / away : 0.;
  spot = centre + shake + q.xy * zoom;
  gl_Position = vec4(spot.x / screen.x * 2. - 1., 1. - spot.y / screen.y * 2., 0., 1.);
}

float under(vec4 box) {
  vec2 d = max(max(box.xy - spot, spot - box.zw), 0.);
  return 1. - smoothstep(0., 64., length(d));
}

/** 1 under a text, 0 away from it: the letters make room, so words need no box behind them. */
float quiet() { return max(under(words[0]), under(words[1])); }

void hide() { gl_Position = vec4(3., 3., 3., 1.); gl_PointSize = 0.; }
`;

/** Rain: the letters stand still, only the light runs down the column. */
export const RAIN = `${SHARED}
attribute vec4 place;  // x, y, z, size
attribute vec4 drop;   // the column's seed, row, speed, hue
uniform float dolly;

void main() {
  float seed = drop.x, trail = 11. + seed * 24., gap = trail * (1.35 + fract(seed * 7.31) * 1.5);
  float behind = mod(drop.z * rainTime + seed * 431.7 - drop.y, gap);
  float light = behind < trail ? exp(-behind / (trail * .36)) : 0.;
  if (light < .05) { hide(); return; }
  project(vec3(place.xy, place.z + dolly));
  if (zoom == 0.) { hide(); return; }

  float head = 1. - smoothstep(.3, 1.5, behind);
  bool close = zoom > 1.;
  float blur = close ? clamp((zoom - 1.1) * 1.2, 0., 1.) : clamp((.62 - zoom) * 1.6, 0., .5);
  float fog = close ? mix(1., .34, blur) : smoothstep(.16, 1.02, zoom);
  vec2 toLamp = spot - lamp.xy;
  float strength = light * fog * .92 * (1. - .93 * quiet());
  strength *= 1. + 1.6 * lamp.w * exp(-dot(toLamp, toLamp) / (2. * lamp.z * lamp.z));
  ink = vec4(mix(drop.w > .93 ? AMBER : TEAL, SPARK, head * .92) * (1. + head * .5), strength);

  float flicker = step(.84, chance(drop.yx)) * floor(rainTime * 6.);
  float letter = floor(chance(vec2(seed * 97.3 + flicker, drop.y * 1.7)) * 64.);
  glyph = vec4(mod(letter, 16.), floor(letter / 16.), blur, 0.);
  gl_PointSize = place.w * zoom * camera.w;
}`;

/** A picture: printed by the rain from top to bottom, broken by a touch, and typed again by the agents. */
export const PICTURE = `${SHARED}
attribute vec4 place;  // x, y, z, size; for a spiral arm: arm, way along it, offset, size
attribute vec4 tint;   // tone, coolness (agents' teal), redness (refused); for an arm also its reach
attribute vec4 cell;   // the column's seed, row from 0 to 1, letter, kind
uniform float age;     // seconds since this picture began
uniform float leaving; // seconds since it was let go, or below 0
uniform float punch;
uniform vec2 arms;      // of the galaxy: how many there are, and how many already burn
uniform vec4 hits[8];  // x, y, when, reach; a reach below 0 is a refusal

const float BALL = 1., ARM = 2., CORE = 3., BLINK = 4.;
bool is(float kind) { return abs(cell.w - kind) < .5; }

vec3 ramp(float tone, float cool, float red) {
  vec3 warm = tone < .55 ? mix(EMBER, AMBER, tone / .55) : mix(AMBER, CREAM, (tone - .55) / .45);
  vec3 cold = tone < .55 ? mix(DEEP, TEAL, tone / .55) : mix(TEAL, ICE, (tone - .55) / .45);
  return mix(mix(warm, cold, cool), mix(DARK_RED, RED, clamp(tone * 1.25, 0., 1.)), red) * 1.12;
}

void main() {
  vec3 q = place.xyz;
  float seed = cell.x, tone = tint.x, cool = tint.y, red = tint.z, keep = 1., heat = 0.;

  if (is(BALL) || is(CORE)) {
    float turn = rainTime * (is(BALL) ? .075 : .3);
    q = vec3(q.x * cos(turn) + q.z * sin(turn), q.y, q.z * cos(turn) - q.x * sin(turn));
    vec3 n = normalize(q);
    if (n.z < -.02) { hide(); return; }
    if (is(BALL)) {
      float lit = clamp(dot(n, normalize(vec3(-.62, -.34, .62))), 0., 1.), rim = pow(1. - n.z, 3.);
      tone = clamp(lit * tone * 1.08 + .07 + .42 * rim * step(0., n.x + .35), 0., 1.);
      cool = clamp(1.2 - lit * 3.2, 0., 1.);
    } else {
      float lit = clamp(dot(n, normalize(vec3(-.3, -.4, .85))), 0., 1.);
      tone = clamp(tone * (.22 + .72 * lit) + .06, 0., 1.);
      cool = 0.;
    }
  } else if (is(ARM)) {
    float way = fract(place.y - rainTime * .028), reach = tint.w * (.17 + .83 * way);
    float angle = place.x * 6.28318 / arms.x - way * 2.7 + rainTime * .11;
    vec2 aside = vec2(place.z, tint.z) * tint.w * (.03 + .11 * way);
    q = vec3(cos(angle) * (reach + aside.x), sin(angle) * (reach + aside.x), aside.y);
    q = vec3(q.x, q.y * .46 - q.z * .89, q.y * .89 + q.z * .46);
    q.xy = vec2(q.x * .955 - q.y * .295, q.x * .295 + q.y * .955);
    red = 0.;
    tone = tint.x * (1. - smoothstep(.7, 1., way)) * (.5 + .32 * (1. - way));
    cool = 1. - .96 * (1. - smoothstep(.04, .34, way));
    if (place.x > arms.y - .5) tone *= .55;
    heat = .5 * step(.985, tint.x);
  } else if (is(BLINK)) {
    keep = step(.45, fract(clock * .85));
  } else {
    float behind = mod(rainTime * 15. + seed * 431. - cell.y * 86., 58. + seed * 50.);
    float drop = behind < 26. ? exp(-behind / 6.) : 0.;
    tone = clamp(tone * (.93 + .3 * drop), 0., 1.);
    heat = drop * .24;
  }
  if (tone < .055) { hide(); return; }

  // Broken by a touch: the letters fly off, fall, and come back typed row by row.
  float since = 99., back = 0., refused = 0.;
  vec2 push = vec2(0.);
  for (int i = 0; i < 8; i++) {
    float reach = abs(hits[i].w), t = clock - hits[i].z;
    vec2 d = (q.xy - hits[i].xy) / reach;
    if (t >= 0. && t < 4.2 && length(d) < .74 + .42 * chance(q.xy + seed) && t < since) {
      since = t;
      push = d;
      refused = step(hits[i].w, 0.);
      back = .62 + refused * .75 + (d.x * .5 + .5) * .28 + chance(vec2(floor(q.y / place.w), 3.)) * .55;
    }
  }
  if (since < back) {
    float t = max(0., since - refused * .6);
    red = max(red, refused);
    q.xy += push * vec2(260., 190.) * t + vec2(0., 1500. * t * t - 90. * t);
    keep *= 1. - smoothstep(.16, .56, t);
  } else if (since < 99.) heat = max(heat, exp(-(since - back) * 4.2));

  float printed = age * 1.05 - (seed * .62 + cell.y * .74);
  if (printed < 0.) { hide(); return; }
  heat = max(heat, exp(-printed * 5.));

  float gone = leaving - seed * .26;
  if (gone > 0.) {
    q.y += 1700. * gone * gone;
    keep *= 1. - smoothstep(.08, .5, gone);
    cool = max(cool, min(1., gone * 4.));
  }
  if (keep < .02) { hide(); return; }

  project(q * punch);
  if (zoom == 0.) { hide(); return; }
  ink = vec4(mix(ramp(tone, cool, red), SPARK, clamp(heat, 0., 1.) * .86), keep * (1. - .86 * quiet()));
  glyph = vec4(mod(cell.z, 16.), floor(cell.z / 16.) + 4., 0., .13 + .45 * tone + heat * .2);
  gl_PointSize = place.w * zoom * camera.w * punch;
}`;

/** The letter sheet holds every letter crisp (red) and soft (green); a picture's letters also hide the rain behind them. */
export const PAINT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D sheet;
varying vec4 ink, glyph;

void main() {
  vec2 p = gl_PointCoord, letter = texture2D(sheet, (glyph.xy + p) / vec2(16., 8.)).rg;
  float inCell = step(abs(p.x - .5), .3), paper = glyph.w * inCell;
  float light = mix(letter.x, letter.y * 1.25, glyph.z) + paper;
  gl_FragColor = vec4(ink.rgb * light * ink.a, glyph.w > 0. ? inCell * ink.a * .94 : 0.);
}`;
