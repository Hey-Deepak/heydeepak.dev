// node scripts/ask.test.mjs: the search that answers "Ask this page". test_ask.py runs it with the other tests.
import assert from 'node:assert/strict';
import {search, wordsOf} from '../site/src/jsMain/resources/public/film/ask.js';

const line = (id, question, text, also = '', isShort = false) => ({id, question, text, also, isShort});
const PAGE = [
  line('night', 'What happened that night?', '26 tries at 14 repairs, and 6 went live.', 'result sleep', true),
  line('night', 'What happened that night?', 'The 26 tries of that night, at 14 repairs.', 'result sleep'),
  line('no', 'Who says no?', 'A second agent. It can’t change anything.', 'check review', true),
  line('no', 'Who says no?', 'That log had become 1,045 MB, so one agent builds the repair.', 'check review'),
  line('wrong', 'What went wrong?', 'I got a diary, and my memory became worse.', 'break bug', true),
  line('copy', 'What can I copy?', 'Take another agent that can’t edit.', 'tips start try'),
  line('copy', 'What can I copy?', 'Four things.', 'tips start try', true),
];
const asks = (question) => search(question, PAGE)?.id ?? null;

assert.deepEqual(wordsOf('How are the repairs repaired? Repairing!'), ['repair', 'repair', 'repair']);
assert.deepEqual(wordsOf('pages, page'), ['pag', 'pag']);
assert.equal(asks('how many repairs went live?'), 'night');
assert.equal(asks('who is the second agent'), 'no');
assert.equal(asks('how big was the log'), 'no');
assert.equal(asks('did anything break'), 'wrong', 'words that only the author added');
assert.equal(asks('how do I start'), 'copy', 'the added word counts more than "started" in another answer');
assert.equal(asks('what is the weather in Paris'), null, 'the page doesn’t know');
assert.equal(asks('who are you'), null, 'only small words');
assert.equal(asks(''), null);
assert.equal(search('tips', PAGE).isShort, true, 'the short answer comes first');
