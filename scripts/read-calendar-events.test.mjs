import assert from 'node:assert/strict';
import test from 'node:test';
import {addRsvp,googleRsvp} from './read-calendar-events.mjs';

test('adds RSVP to every event without filtering by status', () => {
  const make = status => ({text:`1:30pm to 1:45pm, Meeting, Calendar: Work, ${status}, No location, December 7, 2026\nMeeting`,calendarId:'work@example.test'});
  const events = ['Accepted','Needs RSVP','Declined','Tentative'].map(make);
  const result = addRsvp({outputs:{range:'December 7',events}});
  assert.equal(result.outputs.events.length,events.length);
  assert.deepEqual(result.outputs.events.map(row=>row.rsvpStatus),['accepted','needsAction','declined','tentative']);
  assert.equal(result.outputs.events[0].calendarId,'work@example.test');
});

test('uses the accessible summary and leaves unreported statuses unknown', () => {
  assert.equal(googleRsvp({text:'Going',attributes:{'aria-label':'1pm to 2pm, Check-in, Calendar: Work, Accepted, Location: Zoom, December 7, 2026'}}),'accepted');
  assert.equal(googleRsvp({text:'1pm to 2pm, Accepted, Calendar: Work, No location, December 7, 2026'}),null);
  assert.equal(googleRsvp({text:'1pm to 2pm, Planning, Calendar: Work, Location: Hotel, Accepted, No location, December 7, 2026'}),null);
  assert.equal(googleRsvp({text:'Missing accessibility summary'}),null);
});
