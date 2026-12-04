import assert from 'node:assert/strict';
import test from 'node:test';
import {preview} from './work-calendar-preview.mjs';

const ids={personal:'me',tenkr:'shared',artium:'work',outlook:'office'};
const range='2026-12-04 through 2026-12-17 (visible week)';
const make=(calendarId, title='Original', status='accepted')=>({calendarId,rsvpStatus:status,availability:'busy',
  text:'1pm to 2pm, '+title+', Calendar: Work, No location, December 7, 2026\n'+title});
const week=events=>({range,events,filters:[]});
test('mirrors only accepted busy primaries and prevents reverse copying',()=>{
  const input={personal:week([make('me'),make('family'),make('shared','Standup','needsAction')]),
    artium:week([make('work','OOO'),make('work','[AlixPartners] Board'),make('work','Lunch')]), outlook:week([])};
  const report=preview(input,ids);
  assert.deepEqual(report.proposed.map(x=>[x.destination,x.title]),[['outlook','OOO'],['outlook','[Artium] Lunch']]);
  assert.equal(report.alreadyPresent,1);
  assert.equal(report.excluded,4);
});
test('holds unknown source, missing availability and Outlook Busy without RSVP',()=>{
  const input={personal:week([{...make('me'),availability:null},make(null)]),artium:week([]),outlook:week([{
    attributes:{'aria-label':'Team, 1:00 PM to 2:00 PM, Monday, December 7, 2026, Busy'}}])};
  const result=preview(input,ids);
  assert.equal(result.proposed.length,0);
  assert.equal(result.review.length,3);
  assert.ok(result.review[2].reasons.includes('acceptance unverified'));
});
test('rejects different date ranges and prevents duplicate creates from a filtered destination',()=>{
  const input={personal:week([make('shared')]),artium:week([]),outlook:{...week([]),filters:[{}]}};
  assert.deepEqual(preview(input,ids).proposed.map(x=>x.destination),['artium']);
  input.outlook.range='other';
  assert.throws(()=>preview(input,ids),/ranges differ/);
});
