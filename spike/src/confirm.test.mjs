// Tests for src/confirm.js, the app's own yes/no question.
//
//   node src/confirm.test.mjs
//   for b in model_first_is_safe model_no_checks model_loses_destructive \
//            dismiss_runs_safe answer_any_id queue_replaces; do
//     BREAK=$b node src/confirm.test.mjs >/dev/null 2>&1; echo "$b -> $?"
//   done
//
// Every one must print 1.
import * as real from './confirm.js';

const BREAK = process.env.BREAK || '';
const F = { ...real };

// The dialog on screen, as the view would see it.
let shown = null;
real.subscribe((d) => { shown = d; });

if (BREAK === 'model_first_is_safe') {
  F.dialogModel = (t, b, buttons, o) => {
    const m = real.dialogModel(t, b, buttons, o);
    return { ...m, safe: { text: buttons[0].text, onPress: buttons[0].onPress || null }, other: { ...m.other, text: buttons[1].text, onPress: buttons[1].onPress || null } };
  };
} else if (BREAK === 'model_no_checks') {
  F.dialogModel = (t, b, buttons, o) => {
    try { return real.dialogModel(t, b, buttons, o); } catch { return { title: t, body: b, safe: { text: '?', onPress: null }, other: { text: '?', onPress: null, destructive: false }, onDismiss: null }; }
  };
} else if (BREAK === 'model_loses_destructive') {
  F.dialogModel = (...a) => { const m = real.dialogModel(...a); return { ...m, other: { ...m.other, destructive: false } }; };
} else if (BREAK === 'dismiss_runs_safe') {
  F.callbackFor = (m, w) => real.callbackFor(m, w === 'dismiss' ? 'safe' : w);
  F.respond = (id, w) => real.respond(id, w === 'dismiss' ? 'safe' : w);
} else if (BREAK === 'answer_any_id') {
  F.respond = (id, w) => (shown ? real.respond(shown.id, w) : false);
} else if (BREAK === 'queue_replaces') {
  F.confirm = (...a) => { while (shown) real.respond(shown.id, 'none'); real.confirm(...a); };
}

let ran = 0;
let fails = 0;
function check(name, ok, detail) {
  ran += 1;
  if (!ok) { fails += 1; console.log(`FAIL  ${name}${detail === undefined ? '' : `  -> ${detail}`}`); } else console.log(`ok    ${name}`);
}
function throws(fn) { try { fn(); return false; } catch { return true; } }

const log = [];
const btn = (text, style, tag) => ({ text, style, onPress: tag ? () => log.push(tag) : undefined });

console.log('dialogModel: which button is safe, whichever order they come in');
{
  const a = F.dialogModel('Discard this card?', 'Body', [btn('Keep editing', 'cancel'), btn('Discard', 'destructive')]);
  check('cancel-styled is the safe one', a.safe.text === 'Keep editing', a.safe.text);
  check('the other is the action asked about', a.other.text === 'Discard', a.other.text);
  check('and a destructive one says so', a.other.destructive === true);
  const b = F.dialogModel('Already in Photos', 'Body', [btn('Save again'), btn('OK', 'cancel')]);
  check('cancel listed second is still the safe one', b.safe.text === 'OK', b.safe.text);
  check('a plain action is not destructive', b.other.destructive === false);
  check('an empty body is no body', F.dialogModel('T', '', [btn('A', 'cancel'), btn('B')]).body === null);
  check('undefined body too (Remove this colour? has none)', F.dialogModel('T', undefined, [btn('A', 'cancel'), btn('B')]).body === null);
}

console.log('dialogModel: a question with no way back is refused');
{
  check('one button', throws(() => F.dialogModel('T', 'B', [btn('A', 'cancel')])));
  check('three buttons', throws(() => F.dialogModel('T', 'B', [btn('A', 'cancel'), btn('B'), btn('C')])));
  check('no cancel', throws(() => F.dialogModel('T', 'B', [btn('A'), btn('B', 'destructive')])));
  check('two cancels', throws(() => F.dialogModel('T', 'B', [btn('A', 'cancel'), btn('B', 'cancel')])));
  check('a button with no words', throws(() => F.dialogModel('T', 'B', [btn('', 'cancel'), btn('B')])));
  check('no title', throws(() => F.dialogModel('', 'B', [btn('A', 'cancel'), btn('B')])));
}

console.log('answers: each runs what it should, and only that');
{
  const m = F.dialogModel('T', 'B', [btn('Keep', 'cancel', 'safe'), btn('Go', 'destructive', 'other')], { onDismiss: () => log.push('dismissed') });
  log.length = 0; const s = F.callbackFor(m, 'safe'); if (s) s();
  check('safe runs the cancel button', log.join() === 'safe', log.join());
  log.length = 0; const o = F.callbackFor(m, 'other'); if (o) o();
  check('other runs the action', log.join() === 'other', log.join());
  log.length = 0; const d = F.callbackFor(m, 'dismiss'); if (d) d();
  check('dismiss runs onDismiss, not Keep (as Alert did with cancelable)', log.join() === 'dismissed', log.join());
  check('an unknown answer runs nothing', F.callbackFor(m, 'maybe') === null);
}

console.log('the queue: a second ask waits for the first, it does not replace it');
{
  log.length = 0;
  F.confirm('First', 'B', [btn('Keep', 'cancel', 'first-safe'), btn('Go', 'destructive', 'first-other')]);
  F.confirm('Second', 'B', [btn('Keep', 'cancel', 'second-safe'), btn('Go', undefined, 'second-other')], { onDismiss: () => log.push('second-dismissed') });
  check('the first is on screen', shown && shown.title === 'First', shown && shown.title);
  const first = shown && shown.id;
  check('a stale id is refused', F.respond(-1, 'other') === false);
  check('and the first is still up', shown && shown.title === 'First');
  check('the right id is taken', F.respond(first, 'other') === true);
  check("the first's action ran", log.join() === 'first-other', log.join());
  check('and the second is now on screen', shown && shown.title === 'Second', shown && shown.title);
  log.length = 0;
  check('a double tap on the first does not answer the second', F.respond(first, 'other') === false);
  check('nothing ran', log.length === 0, log.join());
  const second = shown && shown.id;
  check('Back on the second is taken', F.respond(second, 'dismiss') === true);
  check('and runs its onDismiss only', log.join() === 'second-dismissed', log.join());
  check('nothing is left on screen', shown === null);
}

console.log(`\n${ran - fails}/${ran} checks passed${BREAK ? `  (BREAK=${BREAK})` : ''}`);
process.exit(fails ? 1 : 0);
