/**
 * Overlap: one week view of several people's Google Calendars, with a
 * checkbox for each person and each of their calendars.
 *
 * People add the "Secret address in iCal format" of calendars they own.
 * The links stay in this script's properties (on the deployer's account).
 * Browsers only ever receive cleaned-up event data, never the links.
 */

// Optional. If set, friends must type this code before they can see or add anything.
const GROUP_CODE = '';
// How long a fetched calendar is reused before asking Google again.
const CACHE_SECONDS = 10 * 60;
// One-off events that ended more than this many days ago are dropped.
const KEEP_PAST_DAYS = 120;

const COLORS = ['#e8590c', '#3b5bdb', '#2f9e44', '#c2255c', '#0c8599', '#7048e8', '#e67700', '#5c940d'];

// Only these iCal fields are passed to the page. Descriptions, guest lists,
// organizer emails, video-call links, and attachments are always removed.
const KEEP_PROPS = {
  VERSION: 1, UID: 1, DTSTART: 1, DTEND: 1, DURATION: 1, RRULE: 1, RDATE: 1, EXDATE: 1,
  'RECURRENCE-ID': 1, STATUS: 1, TRANSP: 1, SUMMARY: 1, LOCATION: 1,
  TZID: 1, TZOFFSETFROM: 1, TZOFFSETTO: 1, TZNAME: 1
};
const KEEP_BLOCKS = { VCALENDAR: 1, VEVENT: 1, VTIMEZONE: 1, STANDARD: 1, DAYLIGHT: 1 };

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Overlap')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------------- called from the page ---------------- */

function getPeople(code) {
  checkCode_(code);
  return publicPeople_(loadPeople_());
}

function getFeeds(code, feedIds, force) {
  checkCode_(code);
  const feeds = {};
  loadPeople_().forEach(p => p.feeds.forEach(f => { feeds[f.id] = f; }));

  const out = {};
  const toFetch = [];
  (feedIds || []).forEach(id => {
    const f = feeds[id];
    if (!f) { out[id] = { error: 'This calendar was removed.' }; return; }
    const cached = force ? null : getBig_('ics_' + id);
    if (cached) out[id] = { ics: cached };
    else toFetch.push(f);
  });

  let responses;
  try {
    responses = UrlFetchApp.fetchAll(toFetch.map(f => ({ url: f.url, muteHttpExceptions: true, followRedirects: true })));
  } catch (e) {
    responses = toFetch.map(f => {
      try { return UrlFetchApp.fetch(f.url, { muteHttpExceptions: true, followRedirects: true }); }
      catch (err) { return null; }
    });
  }

  responses.forEach((r, i) => {
    const f = toFetch[i];
    const body = r && r.getResponseCode() === 200 ? r.getContentText() : '';
    if (body.indexOf('BEGIN:VCALENDAR') === -1) {
      out[f.id] = { error: "Google didn't return this calendar. Its secret link may have been reset." };
      return;
    }
    const clean = sanitize_(body, f.busyOnly);
    putBig_('ics_' + f.id, clean);
    out[f.id] = { ics: clean };
  });
  return out;
}

function addFeed(code, form) {
  checkCode_(code);
  const label = String(form.label || '').trim().slice(0, 40);
  const pin = String(form.pin || '');
  const url = String(form.url || '').trim().replace(/^webcal:\/\//i, 'https://');

  if (!label) throw new Error('Give the calendar a name, like "Classes".');
  if (pin.length < 4) throw new Error('Your PIN needs at least 4 characters.');
  if (!/^https:\/\/\S+$/i.test(url)) throw new Error('Paste the full link, starting with https://');
  if (/\/calendar\/embed|\/calendar\/u\/|[?&]cid=/i.test(url)) {
    throw new Error('That is a viewing link. Copy "Secret address in iCal format" instead. It ends in .ics');
  }

  let res;
  try { res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true }); }
  catch (e) { throw new Error("Couldn't open that link. Check that you copied all of it."); }
  if (res.getResponseCode() !== 200 || res.getContentText().indexOf('BEGIN:VCALENDAR') === -1) {
    throw new Error("That link didn't return a calendar. Copy \"Secret address in iCal format\" from the calendar's settings.");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const people = loadPeople_();
    let person;
    if (form.personId) {
      person = people.find(p => p.id === form.personId);
      if (!person) throw new Error('That person is no longer on the list. Reload the page.');
      if (hash_(pin, person.salt) !== person.pinHash) throw new Error('Wrong PIN for ' + person.name + '.');
    } else {
      const name = String(form.name || '').trim().slice(0, 30);
      if (!name) throw new Error('Enter your name.');
      if (people.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        throw new Error(name + ' is already on the list. Pick that name from the menu instead.');
      }
      const used = people.map(p => p.color);
      const salt = Utilities.getUuid();
      person = {
        id: Utilities.getUuid(),
        name: name,
        color: COLORS.find(c => used.indexOf(c) === -1) || COLORS[people.length % COLORS.length],
        salt: salt,
        pinHash: hash_(pin, salt),
        createdAt: Date.now(),
        feeds: []
      };
      people.push(person);
    }
    if (person.feeds.some(f => f.url === url)) throw new Error('That calendar is already added.');

    const feed = { id: Utilities.getUuid(), label: label, url: url, busyOnly: !!form.busyOnly };
    person.feeds.push(feed);
    savePerson_(person);
    return { people: publicPeople_(people), feedId: feed.id };
  } finally {
    lock.releaseLock();
  }
}

function removeFeed(code, personId, feedId, pin) {
  checkCode_(code);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const people = loadPeople_();
    const person = people.find(p => p.id === personId);
    if (!person) throw new Error('That person is no longer on the list. Reload the page.');
    if (hash_(String(pin || ''), person.salt) !== person.pinHash) throw new Error('Wrong PIN for ' + person.name + '.');

    person.feeds = person.feeds.filter(f => f.id !== feedId);
    CacheService.getScriptCache().remove('ics_' + feedId);
    if (person.feeds.length) {
      savePerson_(person);
    } else {
      PropertiesService.getScriptProperties().deleteProperty('person_' + person.id);
      people.splice(people.indexOf(person), 1);
    }
    return publicPeople_(people);
  } finally {
    lock.releaseLock();
  }
}

// colors: { person: '#rrggbb', feeds: { feedId: '#rrggbb' | null } }
// A feed set to null goes back to using the person's main color.
function setColors(code, personId, pin, colors) {
  checkCode_(code);
  const isHex = c => /^#[0-9a-f]{6}$/i.test(String(c || ''));
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const people = loadPeople_();
    const person = people.find(p => p.id === personId);
    if (!person) throw new Error('That person is no longer on the list. Reload the page.');
    if (hash_(String(pin || ''), person.salt) !== person.pinHash) throw new Error('Wrong PIN for ' + person.name + '.');

    if (isHex(colors.person)) person.color = colors.person.toLowerCase();
    const feedColors = colors.feeds || {};
    person.feeds.forEach(f => {
      if (!(f.id in feedColors)) return;
      const c = feedColors[f.id];
      if (c === null) delete f.color;
      else if (isHex(c)) f.color = c.toLowerCase();
    });
    savePerson_(person);
    return publicPeople_(people);
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- storage ---------------- */

function loadPeople_() {
  const all = PropertiesService.getScriptProperties().getProperties();
  return Object.keys(all)
    .filter(k => k.indexOf('person_') === 0)
    .map(k => JSON.parse(all[k]))
    .sort((a, b) => a.createdAt - b.createdAt);
}

function savePerson_(person) {
  PropertiesService.getScriptProperties().setProperty('person_' + person.id, JSON.stringify(person));
}

// What the page is allowed to see: no links, no PIN hashes.
function publicPeople_(people) {
  return people.map(p => ({
    id: p.id,
    name: p.name,
    color: p.color,
    feeds: p.feeds.map(f => ({ id: f.id, label: f.label, busyOnly: !!f.busyOnly, color: f.color || null }))
  }));
}

function checkCode_(code) {
  if (GROUP_CODE && String(code || '') !== GROUP_CODE) throw new Error('GROUP_CODE_REQUIRED');
}

function hash_(pin, salt) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pin, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

/* ---------------- iCal cleanup ---------------- */

function sanitize_(text, busyOnly) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const cutoff = Utilities.formatDate(new Date(Date.now() - KEEP_PAST_DAYS * 864e5), 'UTC', 'yyyyMMdd');
  const out = [];
  let skipDepth = 0;
  let event = null;

  lines.forEach(line => {
    if (!line) return;
    const name = line.split(/[;:]/)[0].toUpperCase();
    const value = line.slice(line.indexOf(':') + 1);

    if (name === 'BEGIN' || name === 'END') {
      const block = value.trim().toUpperCase();
      if (skipDepth || !KEEP_BLOCKS[block]) {
        skipDepth += name === 'BEGIN' ? 1 : -1;
        return;
      }
      if (block === 'VEVENT' && name === 'BEGIN') { event = [line]; return; }
      if (block === 'VEVENT' && name === 'END') {
        event.push(line);
        if (!isStale_(event, cutoff)) Array.prototype.push.apply(out, event);
        event = null;
        return;
      }
      out.push(line);
      return;
    }

    if (skipDepth || !KEEP_PROPS[name]) return;
    if (busyOnly && (name === 'SUMMARY' || name === 'LOCATION')) return;
    (event || out).push(line);
  });
  return out.join('\r\n');
}

// True for events that are entirely in the past, so the page has less to download.
function isStale_(eventLines, cutoff) {
  const get = n => eventLines.find(l => l.split(/[;:]/)[0].toUpperCase() === n);
  const rrule = get('RRULE');
  if (rrule) {
    const until = rrule.match(/UNTIL=(\d{8})/);
    return !!(until && until[1] < cutoff);
  }
  const end = get('DTEND') || get('DTSTART');
  const date = end && end.match(/:(\d{8})/);
  return !!(date && date[1] < cutoff);
}

/* ---------------- cache for large strings ---------------- */

const CHUNK = 40000;

function putBig_(key, str) {
  const n = Math.ceil(str.length / CHUNK);
  if (n > 50) return; // too large to cache; it will be fetched each time
  const parts = {};
  for (let i = 0; i < n; i++) parts[key + '_' + i] = str.substr(i * CHUNK, CHUNK);
  parts[key] = String(n);
  CacheService.getScriptCache().putAll(parts, CACHE_SECONDS);
}

function getBig_(key) {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get(key));
  if (!n) return null;
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(key + '_' + i);
  const got = cache.getAll(keys);
  if (keys.some(k => got[k] == null)) return null;
  return keys.map(k => got[k]).join('');
}
