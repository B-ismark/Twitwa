// What happens after a card is saved: where "View" points, and how long the
// confirmation stays up. Pure, so both rules have a test.

const MEDIA = 'content://media/';
const IMAGES = `${MEDIA}external/images/media/`;

/**
 * The content URI that opens a saved card in the gallery, or null.
 *
 * The native out module (modules/twitwa-out) answers a save with the MediaStore
 * content URI of the row it inserted (content://media/external/images/media/<n>,
 * or external_primary on Android 10), the same URI expo-media-library's
 * `Asset.id` was, so it is used as it is; src/out.js savedAnswer passes it
 * here. A bare number is a MediaStore row id and gets the images prefix. Anything
 * else is refused: this string goes to Linking.openURL, and a URI that is not
 * MediaStore's is not one the app made.
 */
export function viewUri(id) {
  if (typeof id === 'number' && Number.isInteger(id) && id > 0) return `${IMAGES}${id}`;
  if (typeof id !== 'string') return null;
  if (/^[1-9][0-9]*$/.test(id)) return `${IMAGES}${id}`;
  return id.startsWith(MEDIA) && /\/[0-9]+$/.test(id) ? id : null;
}

// 4s, up from 2.5s in 1.0.7: on the device pass the owner found the notices
// easy to miss, and 2.5s is less than it takes to look down from the card,
// find the line and read it.
export const NOTICE_MS = 4000;
// With a button on it: a thumb has to read the sentence, decide, and reach the
// chip, and a chip that vanishes under the finger is worse than none. A
// warning gets the same time: "Skipped 2 that couldn't be opened" is news the
// person did not ask for, about pictures that are not on screen, and it is the
// one notice that explains something missing.
export const NOTICE_ACTION_MS = 6000;

/** How long a notice stays, given whether it carries an action or is a warning. */
export function noticeMs(hasAction, warn = false) {
  return hasAction || warn ? NOTICE_ACTION_MS : NOTICE_MS;
}
