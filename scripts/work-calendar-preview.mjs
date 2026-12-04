// Reads three Browser Recipes week snapshots from stdin. Output is a review report.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {googleRsvp} from './read-calendar-events.mjs';

const months = 'January February March April May June July August September October November December'.split(' ');
const dayPattern = '('+months.join('|')+') (\\d{1,2}), (\\d{4})';
const clock = '(\\d{1,2}(?::\\d{2})?\\s*[ap]m)';
const googleRange = new RegExp('^'+clock+' to '+clock+',', 'i');
const outlookRange = new RegExp('^(.*), '+clock+' to '+clock+', \\w+, '+dayPattern+', (.*)$','i');
const dayEnd = new RegExp(', '+dayPattern+'$');
const mirrored = /^\[(Artium|AlixPartners)\]\s/i;
const ooo = /\b(?:OOO|OOF|out[ -]of[ -]office)\b/i;

function minutes(value) {
  const [,h,m,meridiem] = /^(\d+)(?::(\d+))?\s*([ap])m$/i.exec(value);
  if (+h < 1 || +h > 12 || +(m || 0) > 59) throw Error('Invalid calendar clock');
  return (+h % 12 + (meridiem.toLowerCase()==='p'?12:0))*60 + Number(m || 0);
}
function interval(month, day, year, start, end) {
  const date = [year,String(months.indexOf(month)+1).padStart(2,'0'),day.padStart(2,'0')].join('-');
  const first = minutes(start), last = minutes(end);
  return last > first ? {date,first,last} : null;
}
function event(row, role) {
  const label = row.attributes?.['aria-label'] || row.text?.split('\n')[0] || '';
  if (role === 'outlook') {
    const m = outlookRange.exec(label);
    return {title:m?.[1], time:m && interval(m[4],m[5],m[6],m[2],m[3]),
      busy:row.availability ?? m?.[7].replace(/, Private$/,'').split(', ').at(-1)?.toLowerCase(),
      rsvp:row.rsvpStatus, calendar:row.calendarId};
  }
  const clock = googleRange.exec(label), day = dayEnd.exec(label);
  return {title:row.text?.split('\n')[1],time:clock && day && interval(day[1],day[2],day[3],clock[1],clock[2]),
    busy:row.availability,rsvp:row.rsvpStatus ?? googleRsvp(row),calendar:row.calendarId};
}
export function preview(inputs, ids) {
  if (Object.values(ids).some(x=>typeof x !== 'string' || !x) ||
      new Set([ids.personal,ids.tenkr,ids.artium,ids.outlook]).size !== 4) throw Error('Configure four distinct primary calendars.');
  const report = {ranges:{},proposed:[],review:[],alreadyPresent:0,excluded:0};
  const events = {};
  for (const role of ['personal','artium','outlook']) {
    const data = inputs[role];
    if (!Array.isArray(data?.events) || !data.range) throw Error('Incomplete week read for '+role);
    report.ranges[role] = data.range;
    if (role==='outlook' && data.filters?.length) report.review.push({source:role,reason:'Calendar filter active'});
    events[role] = data.events.map(row=>event(row,role));
  }
  const bounds = Object.values(report.ranges).map(x=>x.match(/^\d{4}-\d{2}-\d{2} through \d{4}-\d{2}-\d{2}/)?.[0]);
  if (!bounds[0] || new Set(bounds).size!==1) throw Error('Calendar date ranges differ.');
  for (const [role,rows] of Object.entries(events)) for (const row of rows) {
    const source = role==='personal' && row.calendar===ids.tenkr ? 'tenkr' : role;
    if (row.calendar && row.calendar!==ids[source] || ['declined','tentative','needsAction'].includes(row.rsvp) ||
        ['free','transparent'].includes(row.busy) || mirrored.test(row.title) || role!=='personal' && ooo.test(row.title)) {
      report.excluded++; continue;
    }
    const title = role==='personal' ? 'OOO' : '['+(role==='artium'?'Artium':'AlixPartners')+'] '+(row.title ?? '');
    const reasons = [];
    if (!row.calendar) reasons.push('primary calendar unverified');
    if (row.rsvp!=='accepted') reasons.push('acceptance unverified');
    if (row.busy!=='busy') reasons.push('busy status unverified');
    if (!row.time || !row.title) reasons.push('event details incomplete');
    if (reasons.length) {report.review.push({source,title,time:row.time,reasons}); continue;}
    for (const destination of ['artium','outlook'].filter(x=>x!==role)) {
      const matches = events[destination].filter(x=>x.title===title && JSON.stringify(x.time)===JSON.stringify(row.time));
      if (matches.some(x=>x.calendar===ids[destination])) report.alreadyPresent++;
      else if (matches.length || destination==='outlook' && inputs.outlook.filters?.length)
        report.review.push({source,destination,title,time:row.time,reason:'Destination needs verification'});
      else report.proposed.push({source,destination,title,time:row.time});
    }
  }
  return report;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const config = JSON.parse(readFileSync(process.argv[2],'utf8'));
  const {personal,tenkr,artium,outlook} = config;
  console.log(JSON.stringify(preview(JSON.parse(readFileSync(0,'utf8')),{personal,tenkr,artium,outlook})));
}
