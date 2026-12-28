/**
 * Unit tests for stripBBCode.
 */

import assert from 'assert';
import { stripBBCode } from './bbcode.ts';
import { DESCRIPTION_MAX, plainText, shownText, withoutDetailsRequest } from '../shared/plainText.ts';

function run(): void {
  // [b]Bold[/b] → "Bold"
  assert.strictEqual(stripBBCode('[b]Bold[/b]'), 'Bold');

  // [i]nested [b]text[/b][/i] → "nested text"
  assert.strictEqual(stripBBCode('[i]nested [b]text[/b][/i]'), 'nested text');

  // [color=red]Red[/color] → "Red"
  assert.strictEqual(stripBBCode('[color=red]Red[/color]'), 'Red');

  // [url=https://x.com]Click[/url] → "Click"
  assert.strictEqual(stripBBCode('[url=https://x.com]Click[/url]'), 'Click');

  // Plain text unchanged
  assert.strictEqual(stripBBCode('Plain text'), 'Plain text');

  // Empty string
  assert.strictEqual(stripBBCode(''), '');

  // Unclosed [b]Unclosed → "Unclosed"
  assert.strictEqual(stripBBCode('[b]Unclosed'), 'Unclosed');

  // All-tag string [b][/b]
  assert.strictEqual(stripBBCode('[b][/b]'), '');

  // Mixed content
  assert.strictEqual(stripBBCode('Start [i]middle[/i] end'), 'Start middle end');

  // Idempotent: plain text unchanged when run again
  const plain = 'No tags here';
  assert.strictEqual(stripBBCode(stripBBCode(plain)), plain);

  // [tag=value] style
  assert.strictEqual(stripBBCode('[size=14]Big[/size]'), 'Big');

  // Nested brackets: [[img]dangerous[/img]] → ""
  assert.strictEqual(stripBBCode('[[img]dangerous[/img]]'), '');

  // Double outer brackets: [[b]Bold[/b]] → ""
  assert.strictEqual(stripBBCode('[[b]Bold[/b]]'), '');

  // Text with nested brackets: Hello [[b]world[/b]] there → "Hello  there"
  assert.strictEqual(stripBBCode('Hello [[b]world[/b]] there'), 'Hello  there');

  // Triple nesting: [[[deep]]] → ""
  assert.strictEqual(stripBBCode('[[[deep]]]'), '');

  // Unmatched single bracket is left as-is (not a valid tag pair)
  assert.strictEqual(stripBBCode('text [ more'), 'text [ more');

  // Only ] bracket remains
  assert.strictEqual(stripBBCode('text ] more'), 'text ] more');

  // Deeply nested (11 levels): should strip up to 10 levels, one [] remains
  const deep11 = '['.repeat(11) + 'x' + ']'.repeat(11);
  const result = stripBBCode(deep11);
  // After 10 iterations: iter 1 strips [x], iters 2-10 strip 9 empty [] pairs
  // Leaves one [] pair (would need 11 iterations to fully strip)
  assert.strictEqual(result, '[]');

  // --- plainText (shared/plainText.ts): descriptions for page heads, the same in the static pages and the app ---
  assert.strictEqual(plainText('[b]Fredagens[/b]\n  bilder '), 'Fredagens bilder', 'markup and line breaks out, one line');
  assert.strictEqual(plainText(null), '');
  assert.strictEqual(plainText(undefined), '');
  assert.strictEqual(plainText('[b][/b] '), '', 'only markup is nothing');
  // the limit: exactly DESCRIPTION_MAX characters stay whole, one more is cut at a word and marked
  assert.strictEqual(DESCRIPTION_MAX, 300);
  const exact = `${'ord '.repeat(74)}ordn`;
  assert.strictEqual(exact.length, 300);
  assert.strictEqual(plainText(exact), exact, 'exactly at the limit: unchanged');
  const over = plainText(`${exact}a`);
  assert.strictEqual(over, `${'ord '.repeat(74).trimEnd()}…`, 'one over: the last, broken word goes');
  assert.strictEqual(plainText('abcdefghij', 5), 'abcde…', 'no space to cut at: cut at the limit');
  assert.strictEqual(plainText('ab cdefghij', 5), 'ab cd…', 'a space in the first half is too early to cut at');
  assert.strictEqual(plainText('abcd fghij', 5), 'abcd…', 'a space in the second half is where it is cut');

  // --- the standing request for more details leaves head descriptions (it stays on the page) ---
  const REQUEST = 'Om du har fler detaljer eller mer information tas det gärna emot, maila till info@example.com';
  assert.strictEqual(withoutDetailsRequest(`Partyt i Elmia. ${REQUEST}`), 'Partyt i Elmia.', 'the usual place: last, after a full stop');
  assert.strictEqual(withoutDetailsRequest(`Partyt (2004). ${REQUEST}`), 'Partyt (2004).');
  assert.strictEqual(withoutDetailsRequest(REQUEST), '', 'the request alone leaves nothing');
  assert.strictEqual(withoutDetailsRequest(`${REQUEST} Mer text.`), ' Mer text.', 'text after the address stays');
  assert.strictEqual(withoutDetailsRequest('Före. om du har fler detaljer eller mer information, hör av dig! Efter.'), 'Före. Efter.', 'without an address: to the end of its sentence, any case');
  assert.strictEqual(withoutDetailsRequest('Före. Om du har fler detaljer eller mer information så'), 'Före.', 'cut off mid-sentence: to the end');
  // twice in one text (an album that repeats it): both go
  assert.strictEqual(withoutDetailsRequest(`Ett. ${REQUEST} Två. ${REQUEST}`), 'Ett. Två.');
  // a full stop glued to the address belongs to the address's word and goes with it; the next sentence stays whole
  assert.strictEqual(withoutDetailsRequest(`Ett. ${REQUEST}. Två.`), 'Ett. Två.');
  // marked up, as an editor might write it: plainText takes the markup out first, so the request is still found
  assert.strictEqual(plainText('Ett. [i]Om du har fler detaljer eller mer information tas det gärna emot, maila till [email]info@example.com[/email][/i]'), 'Ett.');
  // a full stop inside a word (a web address) does not end the sentence: the cut still runs to the mail address
  assert.strictEqual(withoutDetailsRequest('Ett. Om du har fler detaljer eller mer information finns på www.example.com, maila till info@example.com Två.'), 'Ett. Två.');
  assert.strictEqual(withoutDetailsRequest('Ett. Om du har fler detaljer eller mer information, se www.example.com. Två.'), 'Ett. Två.');
  // in the middle of a sentence: the one space before it goes with it, so no double space is left
  assert.strictEqual(withoutDetailsRequest('Skriv gärna om du har fler detaljer eller mer information, tack! Två.'), 'Skriv gärna Två.');
  // only at the start of a word
  assert.strictEqual(withoutDetailsRequest('Hejom du har fler detaljer eller mer information x. Kvar'), 'Hejom du har fler detaljer eller mer information x. Kvar');
  // shownText is the same text with the request left in: what a page prints
  assert.strictEqual(shownText(`[b]Partyt[/b] i\nElmia. ${REQUEST}`), `Partyt i Elmia. ${REQUEST}`);
  assert.strictEqual(shownText(null), '');
  assert.strictEqual(shownText('abcd fghij', 5), 'abcd…');
  // a long run of spaces must not make the search slow (it did, 10 s for 200,000, with any number of spaces allowed before the request)
  const t0 = Date.now();
  withoutDetailsRequest(' '.repeat(200000));
  assert.ok(Date.now() - t0 < 1000, 'linear on spaces');
  // bad path: near misses are not touched
  for (const kept of ['Om du har fler bilder, maila till info@example.com', 'Partyt i Elmia.', '', 'Maila till info@example.com om du har detaljer']) {
    assert.strictEqual(withoutDetailsRequest(kept), kept);
  }
  assert.strictEqual(plainText(`[b]Partyt[/b] i\nElmia. ${REQUEST}`), 'Partyt i Elmia.', 'plainText applies it, after markup and line breaks');
  assert.strictEqual(plainText(REQUEST), '');
  // the limit counts what is left: a text that is short without the request is not cut
  assert.strictEqual(plainText(`${'ord '.repeat(70)}slut. ${REQUEST}`), `${'ord '.repeat(70)}slut.`);

  console.log('bbcode tests passed');
}

run();
