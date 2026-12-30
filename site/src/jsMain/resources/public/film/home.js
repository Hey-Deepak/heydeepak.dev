// The home page: Buddy talks to the visitor, and the film behind the words shows what Buddy is talking about.
import {isSmall, still} from './film.js';
import {letTouch, nameArms, startFilm} from './stage.js';
import {Buddy, decode, pause} from './buddy.js';
import {focusField, listenForTyping, openField} from './ask.js';
import {answerTo} from './answers.js';

const find = (query, within = document) => within.querySelector(query);
const all = (query, within = document) => [...within.querySelectorAll(query)];
const root = document.documentElement, main = find('main'), scenes = all('.scene'), buddy = new Buddy(find('.buddy'));

// The first home page was a terminal. Links into it still work.
const wanted = location.hash.slice(1);
if (main.dataset.terminal.split(' ').includes(wanted)) location.replace(`/terminal#${wanted}`);

const SAID = new Map(scenes.map((scene) => [scene, {title: find('.title', scene).innerHTML, words: find('.say', scene).textContent}]));
const now = {scene: null, visitor: null, seen: new Set(), asked: '', approved: false, broken: 0, pokes: 0, turn: 0};
let film = null, keyboard = 0;

/* What comes next depends on who is here. */
const ROUTES = {
  hiring: ['core', 'factory', 'night', 'contact'],
  product: ['factory', 'night', 'core', 'contact'],
  looking: ['night', 'factory', 'core', 'contact'],
};
const TEASERS = {core: 'Show me real work', factory: 'How do the agents work?', night: 'What happens at night?', contact: 'How do I reach Deepak?'};
const WELCOMES = {hiring: 'Good. Then start with real work. ', product: 'Then try this. ', looking: 'Good. Then I’ll tell you a story. '};

const nextScene = () => ROUTES[now.visitor ?? 'hiring']
  .find((id) => !now.seen.has(id) && !(id === 'night' && now.seen.has('no'))) ?? 'contact';

const goTo = (id, asked = '') => {
  const scene = document.getElementById(id);
  now.asked = asked;
  if (scene !== now.scene) scene.scrollIntoView({behavior: 'instant', block: 'start'});
  enter(scene, true);
};

const say = (words) => buddy.say(words, find('.say', now.scene));
const youSaid = (words) => { find('.you', now.scene).textContent = words; };

/** The letters make room for the words. On a phone Buddy stands on the text, and the picture between the title and Buddy. */
const layOut = () => {
  if (!now.scene) return;
  const top = now.scene.getBoundingClientRect().top, figure = buddy.canvas, small = isSmall();
  const title = find('.title', now.scene).getBoundingClientRect(), talk = find('.talk', now.scene).getBoundingClientRect();
  root.style.setProperty('--stands', `${(small ? talk.top - 4 : talk.bottom) - figure.offsetHeight - top + keyboard}px`);
  if (!film) return;
  if (small) film.goal = [film.goal[0], (title.bottom + talk.top) / 2 - top - (now.scene.id === 'hello' ? 26 : 0)];
  const beside = small ? 0 : figure.offsetWidth + 20;
  film.words = [[title.left, title.top - top, title.right, title.bottom - top], [talk.left - beside, talk.top - top, talk.right, talk.bottom - top]];
};
buddy.onSay = layOut;

/* The agents' names on the picture, like cursors in a shared document. */
const tagLayer = find('.tags');
const [builder, checker] = ['builder', 'checker'].map((name) => {
  const tag = document.createElement('i');
  let hiding = 0;
  tagLayer.append(tag);
  return (x, y, ms, text = name, refuses = false) => {
    tag.textContent = text;
    tag.classList.toggle('no', refuses);
    tag.style.transform = `translate(${Math.max(8, Math.min(innerWidth - 96, x))}px, ${Math.max(60, y)}px)`;
    tag.style.opacity = 1;
    clearTimeout(hiding);
    hiding = setTimeout(() => { tag.style.opacity = 0; }, ms);
  };
});

const greeting = () => {
  const time = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit'}).format(new Date());
  const hour = parseInt(time, 10), isNight = hour < 6 || hour > 22;
  return `Hi. I’m Buddy, one of them. ${isNight ? `It’s ${time} here, so Deepak should be asleep. I’m not. ` : ''}And who are you?`;
};

const isFactory = () => now.scene.id === 'factory';

/** The film shows the scene; in the factory, time stands still until the visitor says yes. */
const roll = () => {
  film?.stop(isFactory() && !now.approved);
  film?.show(isFactory() && now.approved ? 'built' : now.scene.dataset.picture);
};

const enter = async (scene, again = false) => {
  if (scene === now.scene && !again) return;
  const from = now.scene, turn = ++now.turn, isHere = () => now.turn === turn, title = find('.title', scene);
  now.scene = scene;
  const isBuilt = isFactory() && now.approved;
  now.seen.add(scene.id);
  scenes.forEach((other) => other.classList.toggle('on', other === scene));
  for (const tag of tagLayer.children) tag.style.opacity = 0;
  youSaid(now.asked);
  now.asked = '';
  history.replaceState(null, '', scene === scenes[0] ? location.pathname : `#${scene.id}`);

  offerNext(scene);
  if (isFactory()) offer(scene, isBuilt ? 'built' : 'plan');
  if (scene.id !== 'no') title.innerHTML = isBuilt ? BUILT.title : SAID.get(scene).title;
  layOut();
  roll();
  decode(title);
  buddy.happy = false;
  buddy.wave();
  if (scene.id === 'no') count(isHere);
  if (from) buddy.hop();
  else {
    buddy.hold(scene === scenes[0] ? greeting() : SAID.get(scene).words, find('.say', scene));
    await pause(still ? 0 : 500);
    await buddy.arrive();
    if (!isHere()) return;
  }

  const welcome = from === scenes[0] && now.visitor && !isBuilt ? WELCOMES[now.visitor] : '';
  say(isBuilt ? BUILT.words : scene === scenes[0] ? greeting() : welcome + SAID.get(scene).words);
  if (scene !== scenes[0]) return;
  await pause(13000);
  if (isHere() && film && !now.broken && !buddy.talks && !document.activeElement?.matches('input')) {
    say('You can touch Deepak’s face, by the way. If it breaks, I repair it.');
  }
};

const offerNext = (scene) => all('[data-next]', scene).forEach((link) => {
  const id = nextScene();
  link.href = `#${id}`;
  link.textContent = TEASERS[id];
});

/** At the start, the agents show who they are. */
const showAgents = () => {
  if (still || now.scene !== scenes[0]) return;
  const [x, y] = film.at, size = film.stage;
  setTimeout(() => builder(x - size * .22, y - size * .12, 1500), 900);
  setTimeout(() => checker(x + size * .12, y + size * .14, 1500, 'checker: yes'), 2100);
};

/** The second agent says no, 17 times, and you feel each one. */
const count = async (isHere) => {
  const number = find('.count'), times = Number(number.dataset.times);
  if (still) return;
  number.textContent = '0';
  await pause(1150);
  for (let i = 1; i <= times && isHere(); i++) {
    number.textContent = i;
    film?.punch(i === times ? 1.8 : .75);
    await pause(i === times - 1 ? 340 : 125);
  }
  number.textContent = times;
};

/* The factory: nothing moves until the visitor says yes. */
const BUILT = {
  title: 'You said yes.<br>Agents did<br>the rest.',
  words: 'Builders built it, one for each platform. A checker refused one part, so they did it again. Deepak’s team works like this.',
};
const offer = (scene, state) => {
  all('[data-when]', scene).forEach((choices) => { choices.hidden = choices.dataset.when !== state; });
  layOut();
};

const approve = async () => {
  const {scene} = now, turn = ++now.turn, isHere = () => now.turn === turn;
  const [x, y] = film?.at ?? [innerWidth / 2, innerHeight / 2], size = film?.stage ?? 300, at = (right, down) => [x + size * right, y + size * down];
  now.approved = true;
  youSaid('Yes. Build it.');
  offer(scene, 'building');
  buddy.happy = true;
  buddy.hop();
  say('Thank you. Go!');
  film?.stop(false);
  film?.show('built', {after: .9});
  film?.punch(1.2);
  builder(...at(-.2, -.3), 2600, 'builder: android');
  checker(...at(.06, -.05), 2400, 'builder: ios'); // the checker has nothing to check yet, so its tag helps out
  await pause(1500);
  if (!isHere()) return;
  film?.touch(...at(.02, .05), size * .13, true);
  film?.punch(1.4);
  buddy.happy = false;
  checker(...at(.1, .1), 1500, 'checker: no', true);
  say('Wait. The checker says no.');
  await pause(1700);
  if (!isHere()) return;
  checker(...at(.04, .06), 1500, 'builder: again');
  await pause(1500);
  if (!isHere()) return;
  checker(...at(.1, .1), 1900, 'checker: yes');
  buddy.happy = true;
  decode(find('.title', scene), BUILT.title);
  offerNext(scene);
  offer(scene, 'built');
  say(BUILT.words);
};

const sendBack = () => {
  youSaid('No. Send it back.');
  say('Fine. The architect draws it again. Still, nothing is built without your yes.');
  film?.touch(...film.at, film.stage * .5, true);
  film?.punch(1);
};

const answer = (question) => {
  const {say: words, scene} = answerTo(question);
  if (scene && scene !== now.scene.id) {
    goTo(scene, question);
    if (words) say(words);
    return;
  }
  youSaid(question);
  buddy.hop();
  say(words ?? 'You’re looking at it.');
};

/* Touch the face: it breaks, Buddy notices, and the agents repair it. */
const partOf = (across, down) => {
  if (down < .26) return 'Careful, that’s the hair.';
  if (down < .37) return 'That was the forehead.';
  if (down < .53 && across > .12 && across < .72) return 'The glasses! Deepak can’t check anything without them.';
  if (down < .62 && across > .3 && across < .5) return 'Ouch, the nose.';
  return down > .6 ? 'The beard. It grows back, look.' : 'Hey, that was Deepak’s face.';
};
let checking = 0, quietUntil = 0;
const broke = async (x, y, letters) => {
  now.broken += Math.max(0, letters);
  builder(x + 10, y - 6, 1700);
  clearTimeout(checking);
  checking = setTimeout(() => checker(x + 34, y + 26, 1100, 'checker: yes'), 1500);
  if (now.scene !== scenes[0] || performance.now() < quietUntil || buddy.talks) return;
  quietUntil = performance.now() + 7000;
  const {turn} = now, part = partOf((x - film.at[0]) / film.stage + .5, (y - film.at[1]) / film.stage + .5);
  buddy.happy = false;
  buddy.hop();
  const finished = await say(`${part} One moment.`);
  await pause(1300);
  if (!finished || now.turn !== turn || buddy.talks) return;
  buddy.happy = true;
  say(`Fixed. ${now.broken} letters, and a second agent checked them. So, who are you?`);
};

/* The visitor: buttons, links inside this page, and typing. */
const DO = {approve, back: sendBack};
const listen = (button) => { openField(button, 'who is Deepak?', answer); layOut(); };
document.addEventListener('click', (event) => {
  const pressed = event.target.closest('a, button');
  if (!pressed) return;
  if (pressed.dataset.who) now.visitor = pressed.dataset.who;
  if (pressed.dataset.do) DO[pressed.dataset.do]();
  else if (pressed.matches('.listen')) listen(pressed);
  else {
    const id = pressed.hash?.slice(1) || scenes[0].id;
    if (pressed.pathname !== location.pathname || !scenes.some((scene) => scene.id === id)) return;
    event.preventDefault();
    goTo(id, pressed.closest('.ask') ? pressed.textContent : '');
  }
});
buddy.canvas.addEventListener('click', () => {
  buddy.hop();
  buddy.happy = true;
  say(['Hey, that tickles.', 'Careful, I’m working.', 'Yes? I’m listening.'][now.pokes++ % 3]);
});
listenForTyping(() => {
  const choices = all('.on .ask').find((group) => !group.hidden);
  if (choices) focusField(choices);
});
const makeRoom = () => { // a phone's keyboard must not cover the words
  const covered = innerHeight - visualViewport.height - visualViewport.offsetTop;
  keyboard = covered > 120 ? covered : 0;
  root.style.setProperty('--keyboard', `${keyboard}px`);
  root.classList.toggle('typing', keyboard > 0);
};
for (const change of ['resize', 'scroll']) window.visualViewport?.addEventListener(change, makeRoom);

/* Start: Buddy talks at once, and the film joins as soon as it can. */
root.classList.add('js');
const watch = new IntersectionObserver((seen) => { for (const {isIntersecting, target} of seen) if (isIntersecting) enter(target); }, {threshold: .6});
scenes.forEach((scene) => watch.observe(scene));

const galaxy = document.getElementById('core'), names = galaxy.dataset.arms.split(','), factory = document.getElementById('factory');
const inFactory = (query) => find(query, factory).getBoundingClientRect();
film = await startFilm(find('.film'), scenes[0], {
  face: new URL('face.png', import.meta.url).href,
  arms: [names.length, Number(galaxy.dataset.burning)],
  fit: (layout) => (isSmall() ? {...layout, room: inFactory('.talk').top - inFactory('.title').bottom - 14} : layout),
});
addEventListener('resize', layOut);
if (film) {
  if (now.scene) { layOut(); roll(); }
  letTouch(film, root, broke);
  nameArms(film, names, () => now.scene === galaxy, () => { const {left, top, right, bottom} = buddy.canvas.getBoundingClientRect(); return [[left, top, right, bottom]]; });
  showAgents();
  setTimeout(() => ['galaxy', 'moon', 'no', 'human'].forEach((name) => (window.requestIdleCallback ?? setTimeout)(() => film.prepare(name))), 3600);
  window.film = film; // for a look from the console
}
