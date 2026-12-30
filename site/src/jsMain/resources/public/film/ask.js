// Asking the page: the field, and the search that finds the line with the answer. It only counts words, and nothing leaves the browser.
const SMALL_WORDS = new Set(('a about all also am an and any anything are as at be been but by can could did do does ever everything for from get give got had has have ' +
  'he her here him his how i if in into is it its just let like many me much my now of on or our out please say she so some something tell than that the their ' +
  'them then there these they thing this those to too us was we were what when where which who why will with would you your').split(' '));

const KNOWN_ENOUGH = .34; // of a question's weight: with less, the page doesn't know the answer
const IN_QUESTION = .6, IN_ALSO = 1.1, SIDE_BY_SIDE = .5, SHORT_ANSWER = 1.15, LONG_LINE = 120;

/** "Repairs", "repaired" and "repairing" are one word here. */
const stem = (word) => (word.length < 4 ? word : word
  .replace(/ie[sd]$/, 'y')
  .replace(/([^s])s$/, '$1')
  .replace(/(..)(ing|ed|er)$/, '$1')
  .replace(/([^aeiou])\1$/, '$1')
  .replace(/(..)e$/, '$1'));

export const wordsOf = (text) => (text.toLowerCase().replace(/[’']/g, '').match(/[\p{L}\p{N}]+/gu) ?? [])
  .filter((word) => !SMALL_WORDS.has(word)).map(stem);

/**
 * The best of [lines] for what the reader [asks], or null. A line is {text, question, also, isShort}: what it says, the question
 * it stands under, the words that mean the same (Point.also in Posts.kt), and whether it is Buddy's short answer.
 */
export const search = (asks, lines) => {
  const asked = [...new Set(wordsOf(asks))];
  const known = lines.map(({text, question, also}) => ({words: wordsOf(text), question: new Set(wordsOf(question)), also: new Set(wordsOf(also))}));
  const weights = new Map(asked.map((word) => {
    const lineCount = known.filter(({words}) => words.includes(word)).length;
    return [word, Math.log(1 + lines.length / (lineCount + .5))];
  }));
  const whole = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
  let best = null, bestScore = 0;
  lines.forEach((line, i) => {
    const {words, question, also} = known[i];
    let share = 0, score = 0;
    for (const [word, weight] of weights) {
      const fit = words.includes(word) + IN_QUESTION * question.has(word) + IN_ALSO * also.has(word);
      if (fit) share += weight;
      score += weight * fit;
    }
    for (let k = 1; k < asked.length; k++) {
      if (words.some((word, at) => word === asked[k - 1] && words[at + 1] === asked[k])) score += SIDE_BY_SIDE * weights.get(asked[k]);
    }
    score *= (line.isShort ? SHORT_ANSWER : 1) / (1 + words.length / LONG_LINE);
    if (share >= whole * KNOWN_ENOUGH && score > bestScore) [best, bestScore] = [line, score];
  });
  return best;
};

/** A field to ask in; [onQuestion] gets what was typed. */
export const makeField = (placeholder, onQuestion) => {
  const form = document.createElement('form'), input = document.createElement('input');
  Object.assign(input, {type: 'text', placeholder, enterKeyHint: 'send', maxLength: 90, autocomplete: 'off', ariaLabel: placeholder});
  form.className = 'field';
  form.append(input);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    input.value = '';
    if (matchMedia('(hover: none)').matches) input.blur(); // the phone's keyboard would cover the answer
    onQuestion(question);
  });
  return form;
};

/** An "Ask me" button becomes the field. */
export const openField = (button, placeholder, onQuestion) => {
  const form = makeField(placeholder, onQuestion);
  button.replaceWith(form);
  form.firstChild.focus({preventScroll: true});
};

/** Puts the cursor into the field in [place], or opens the one behind its "Ask me" button. */
export const focusField = (place) => {
  const input = place.querySelector('input');
  if (input) input.focus({preventScroll: true});
  else place.querySelector('.listen')?.click();
};

/** A terminal always listens: [onStart] runs when somebody types outside a field. The key lands in the field it focuses. */
export const listenForTyping = (onStart) => addEventListener('keydown', ({key, metaKey, ctrlKey, altKey}) => {
  const isText = key.length === 1 && /\w/.test(key) && !metaKey && !ctrlKey && !altKey;
  if (isText && !document.activeElement?.matches('input')) onStart();
});
