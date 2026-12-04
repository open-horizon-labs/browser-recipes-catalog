#!/usr/bin/env node
// Normalize the RSVP Google Calendar displays on each event chip.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const statuses = new Map([
  ['Accepted','accepted'],
  ['Declined','declined'],
  ['Tentative','tentative'],
  ['Maybe','tentative'],
  ['Needs RSVP','needsAction'],
]);

export function googleRsvp(row) {
  const label = row.attributes?.['aria-label'] || row.text?.split('\n', 1)[0];
  // The event title may contain any of these words. RSVP is the field directly
  // before the location, in the accessibility summary that ends in a date.
  const match = label?.match(/, (Accepted|Declined|Tentative|Maybe|Needs RSVP), (?:No location|Location: .*), [A-Za-z]+ \d{1,2}, \d{4}$/u);
  if (!match) return null;
  // If the purported status only occurs inside the location, it is not an RSVP.
  if (/(?:, Location: |, No location, )/.test(label.slice(0, match.index))) return null;
  return statuses.get(match[1]);
}

export function addRsvp(result) {
  if (!Array.isArray(result.outputs?.events)) {
    throw new Error('Expected a completed Google Calendar read with outputs.events.');
  }
  return {...result,outputs:{...result.outputs,events:result.outputs.events.map(row => ({
    ...row,rsvpStatus:googleRsvp(row),
  }))}};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.stdout.write(JSON.stringify(addRsvp(JSON.parse(readFileSync(0,'utf8'))),null,2)+'\n');
  } catch (error) {
    process.stderr.write(error.message+'\n');
    process.exitCode = 1;
  }
}
