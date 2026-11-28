// Twitwa's own yes/no question, in place of react-native's Alert.alert.
//
// WHY NOT Alert. On Android, Alert.alert draws the platform's AppCompat dialog
// with the app theme it was given, Theme.AppCompat.DayNight: square-ish
// corners, plain text buttons in the theme's accent, none of Paper, Ink,
// Surface or Signal. It was the one piece of the app that did not look like
// the app, and the owner called it out on the 1.0.7 device pass (2026-11-28).
// The card that replaces it is drawn by ConfirmHost in App.js, from the same
// tokens as the Style sheet.
//
// THE SHAPE IS Alert's ON PURPOSE. `confirm(title, body, buttons, options)`
// takes exactly what Alert.alert took at the four places that asked, so each
// call site changed by one word and its callbacks, which carry the subtle
// parts (the share-in ask's stale-answer rule, Discard's "is it still the same
// card" check), are untouched.
//
// This file is the state and the rules, with no react-native import, so a
// desktop test can load it. The view only renders `current` and calls
// `respond`.

/**
 * Which button is the safe one, and which is the other, for a two-button ask.
 *
 * The safe button is the one marked `style: 'cancel'` (Keep editing, OK,
 * Cancel): it leaves things as they are. It is drawn filled, because the
 * choice that loses nothing is the one a hurried thumb should land on. The
 * other is the action being asked about, drawn as an outline, and marked
 * `destructive` when the caller said so.
 *
 * Exactly two buttons, one of them `cancel`, is what every ask in this app is.
 * Anything else is a programming error, and it throws here, in a desktop test
 * or the first time the ask is shown in development, rather than drawing a
 * question with no way back.
 */
export function dialogModel(title, body, buttons, options) {
  if (typeof title !== 'string' || title === '') throw new Error('confirm: a title is required');
  if (!Array.isArray(buttons) || buttons.length !== 2) throw new Error('confirm: exactly two buttons');
  const safe = buttons.filter((b) => b && b.style === 'cancel');
  const other = buttons.filter((b) => b && b.style !== 'cancel');
  if (safe.length !== 1 || other.length !== 1) throw new Error("confirm: one button must be style 'cancel'");
  for (const b of buttons) {
    if (typeof b.text !== 'string' || b.text === '') throw new Error('confirm: every button needs text');
  }
  return {
    title,
    body: typeof body === 'string' && body !== '' ? body : null,
    safe: { text: safe[0].text, onPress: safe[0].onPress || null },
    other: { text: other[0].text, onPress: other[0].onPress || null, destructive: other[0].style === 'destructive' },
    onDismiss: options && typeof options.onDismiss === 'function' ? options.onDismiss : null,
  };
}

/**
 * What an answer runs. `safe` and `other` run their button's onPress;
 * `dismiss` (Back, or a tap outside the card) runs `onDismiss` and nothing
 * else, which is what Alert.alert did with `cancelable: true`. The share-in
 * ask passes its Keep editing as onDismiss for that reason: a question waved
 * away must still settle the pictures it was about.
 */
export function callbackFor(model, which) {
  if (!model) return null;
  if (which === 'safe') return model.safe.onPress;
  if (which === 'other') return model.other.onPress;
  if (which === 'dismiss') return model.onDismiss;
  return null;
}

// --- the one live queue ------------------------------------------------------
//
// A queue, not a slot. Alert stacked its dialogs; a second ask that arrived
// while one was up (a share landing during "Discard this card?") would
// otherwise replace the first, and the first's callback would never run. The
// front entry is the one shown; answering it shows the next.

let queue = [];
let nextId = 1;
const listeners = new Set();

function publish() {
  const head = queue.length ? queue[0] : null;
  for (const fn of listeners) fn(head);
}

/** Ask. Same arguments as Alert.alert. */
export function confirm(title, body, buttons, options = undefined) {
  const model = dialogModel(title, body, buttons, options);
  queue = [...queue, { ...model, id: nextId++ }];
  publish();
}

/** Calls `fn` with the dialog to show (or null) now and on every change. */
export function subscribe(fn) {
  listeners.add(fn);
  fn(queue.length ? queue[0] : null);
  return () => listeners.delete(fn);
}

/**
 * Answers the dialog on screen. `id` must be the one being answered: a second
 * tap that lands after the first has already closed it (a double tap on
 * Discard) would otherwise answer the NEXT question in the queue, unseen.
 * Returns true when the answer was taken.
 */
export function respond(id, which) {
  if (!queue.length || queue[0].id !== id) return false;
  const [head, ...rest] = queue;
  queue = rest;
  publish();
  const run = callbackFor(head, which);
  if (run) run();
  return true;
}
