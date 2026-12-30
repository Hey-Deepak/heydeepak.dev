// A page you can ask: the film on top, the map of its questions, Buddy walking along it, and a field that finds the right line.
import {isSmall, still} from './film.js';
import {letTouch, nameArms, startFilm} from './stage.js';
import {Buddy, decode, pause} from './buddy.js';
import {focusField, listenForTyping, makeField, openField, search} from './ask.js';
import {layRoad} from './road.js';

const find = (query, within = document) => within.querySelector(query);
const all = (query, within = document) => [...within.querySelectorAll(query)];
const main = find('main'), hero = find('.hero'), map = find('.map'), rail = find('.rail'), points = all('.point');
const READING_LINE = .4; // of the window's height: the question above it is the one you are at
const STEP_MS = 520; // how long Buddy walks to the next one, as in film.css
document.documentElement.classList.add('js');

/* The top: Buddy says what the page is about, and the film shows it. */
const host = new Buddy(find('.buddy', hero)), line = find('.say', hero);
const boxIn = (element) => {
  const {left, top, right, bottom} = element.getBoundingClientRect(), at = hero.getBoundingClientRect();
  return [left - at.left, top - at.top, right - at.left, bottom - at.top];
};
const play = async () => {
  const words = 'lost' in main.dataset ? `I looked everywhere for ${decodeURI(location.pathname).slice(0, 40)}. It isn’t here. But these are.` : line.textContent;
  host.hold(words, line);
  decode(find('.title', hero));
  const head = find('.head', hero), speaks = find('.speaks', hero), names = hero.dataset.arms?.split(',');
  const between = () => [boxIn(head)[3], boxIn(speaks)[1]]; // on a phone: where the picture may stand
  const fit = (layout) => {
    if (!isSmall()) return layout;
    const [top, bottom] = between();
    return {...layout, stage: Math.min(layout.stage, (bottom - top) * 1.3)};
  };
  startFilm(find('.film', hero), hero, {fit, arms: names && [names.length, Number(hero.dataset.burning)]}).then((film) => {
    if (!film) return;
    const makeRoom = () => {
      film.words = [boxIn(head), boxIn(speaks)];
      const [top, bottom] = between();
      if (isSmall()) film.goal = [film.goal[0], (top + bottom) / 2 + 12];
    };
    makeRoom();
    addEventListener('resize', makeRoom);
    host.onSay = makeRoom;
    film.show(hero.dataset.picture);
    letTouch(film, hero, () => { if (!host.talks) host.hop(); });
    if (names) nameArms(film, names, () => !film.asleep, () => []);
  });
  await pause(still ? 0 : 400);
  await host.arrive();
  host.wave();
  host.say(words, line);
};
const opening = new IntersectionObserver(([{isIntersecting}]) => { // not before it is seen: a link may open the page further down
  if (!isIntersecting) return;
  opening.disconnect();
  play();
});
opening.observe(hero);

/* Asking: the reader's question lands above the line that answers it. */
const readable = (element) => {
  const copy = element.cloneNode(true);
  all('[aria-hidden]', copy).forEach((mark) => mark.remove());
  return copy.textContent;
};
const lines = points.length
  ? points.flatMap((point) => all('p, li, tr, figcaption, dd', point).map((element) => ({
    element,
    point,
    text: element.matches('dd') ? `${element.previousSibling.textContent} ${readable(element)}` : readable(element),
    question: find('h2', point).textContent,
    also: point.dataset.also,
    isShort: element.matches('.short'),
  })))
  : all('.story li a').map((link) => ({link, text: link.dataset.short, question: link.textContent, also: `${link.dataset.also} ${find('h2', link.closest('.story')).textContent}`}));
let asked = null, found = null;
const closeSheet = () => { if (rail?.matches('[popover]')) rail.togglePopover(false); };
const ask = (question, reply) => {
  const best = search(question, lines);
  if (!best) { reply(points.length ? 'That’s not on this page. But I know all the questions on the map.' : 'I don’t have that yet.'); return; }
  if (best.link) { location.href = best.link.href; return; }
  closeSheet();
  asked?.remove();
  found?.classList.remove('found');
  asked = Object.assign(document.createElement('p'), {className: 'you asked', textContent: question});
  found = best.element;
  let block = found;
  while (block.parentElement !== best.point) block = block.parentElement;
  block.before(asked);
  found.classList.add('found');
  found.scrollIntoView({behavior: still ? 'instant' : 'smooth', block: 'center'});
};
const askHost = (question) => ask(question, (words) => host.say(words, line));
find('.listen', hero)?.addEventListener('click', ({currentTarget}) => openField(currentTarget, points.length ? 'your question' : 'what broke?', askHost));

/* The map: a road from question to question. Buddy stands where you are, or where you point. */
const walk = (buddy, x, y) => {
  buddy.canvas.style.transform = `translate(${x}px, ${y}px)`;
  buddy.walks = !still;
  clearTimeout(buddy.arriving);
  buddy.arriving = setTimeout(() => { buddy.walks = false; }, STEP_MS);
};
let standOnMap = () => {};
if (map) {
  const stations = all('li', map), walker = new Buddy(find('.buddy', map)), road = find('.road', map);
  const node = (station) => {
    const {left, top, height} = getComputedStyle(station, '::before'), half = parseFloat(height) / 2;
    return [station.offsetLeft + parseFloat(left) + half, station.offsetTop + parseFloat(top) + half];
  };
  const stand = (index) => {
    const [x, y] = node(stations[Math.max(0, index)]), {offsetWidth, offsetHeight} = walker.canvas;
    walk(walker, x - offsetWidth / 2, y - offsetHeight * .8);
  };
  layRoad(road, () => {
    const places = stations.map(node), [[start]] = places;
    return [[start, 0], ...places.flatMap(([x, y], i) => { // on its way to the right, the road goes around the words
      const goesRight = places[i + 1]?.[0] > x;
      return goesRight ? [[x, y], [x, stations[i].offsetTop + stations[i].offsetHeight]] : [[x, y]];
    })];
  });
  stations.forEach((station, index) => {
    station.addEventListener('pointerenter', () => stand(index));
    station.addEventListener('focusin', () => stand(index));
  });
  find('ol', map).addEventListener('pointerleave', () => stand(current));
  addEventListener('resize', () => stand(current));
  standOnMap = (index) => {
    if (index >= 0) stations[index].classList.add('seen');
    stand(index);
  };
}

/* Next to the text: the same questions, and Buddy at the one you are reading. On a phone they are one tap away. */
let current = -1;
if (rail && points.length) {
  const items = all('li', rail), guide = new Buddy(find('.buddy', rail));
  const reply = Object.assign(document.createElement('p'), {className: 'say', hidden: true});
  rail.append(makeField('Ask this page', (question) => {
    reply.hidden = true;
    ask(question, (words) => { reply.hidden = false; guide.say(words, reply); });
  }), reply);

  const dock = document.createElement('a'), number = document.createElement('span'), question = document.createElement('b'), label = document.createElement('i');
  Object.assign(dock, {className: 'dock', href: '#map'});
  label.textContent = 'Map';
  dock.append(number, question, label);
  main.append(dock);
  dock.addEventListener('click', (event) => {
    if (!rail.matches('[popover]')) return;
    event.preventDefault();
    rail.showPopover();
    stand();
  });
  rail.addEventListener('click', ({target}) => { if (target.closest('a')) closeSheet(); });
  const foldOnPhones = () => { if (rail.showPopover) rail.toggleAttribute('popover', isSmall()); };
  foldOnPhones();
  addEventListener('resize', foldOnPhones);

  const stand = () => {
    const item = items[Math.max(0, current)];
    walk(guide, 0, item.offsetTop + item.offsetHeight / 2 - guide.canvas.offsetHeight * .62);
  };
  const follow = () => {
    const tops = points.map((point) => point.getBoundingClientRect().top), isOver = find('.end').getBoundingClientRect().top < innerHeight * READING_LINE;
    const index = tops.filter((top) => top < innerHeight * READING_LINE).length - 1;
    main.classList.toggle('reading', index >= 0 && !isOver);
    if (index === current) return;
    current = index;
    items.forEach((item, i) => {
      if (i === index) find('a', item).setAttribute('aria-current', 'true');
      else find('a', item).removeAttribute('aria-current');
    });
    if (index >= 0) {
      items[index].classList.add('seen');
      number.textContent = `${index + 1}/${points.length}`;
      question.textContent = items[index].textContent;
    }
    stand();
    standOnMap(index);
  };
  let isWaiting = false;
  addEventListener('scroll', () => {
    if (isWaiting) return;
    isWaiting = true;
    requestAnimationFrame(() => { isWaiting = false; follow(); });
  }, {passive: true});
  addEventListener('resize', stand);
  follow();
  stand();
  standOnMap(current);
}

listenForTyping(() => {
  if (isSmall()) return; // there the field is in the sheet
  if (main.classList.contains('reading')) focusField(rail);
  else if (hero.getBoundingClientRect().bottom > innerHeight / 2) focusField(hero);
});
