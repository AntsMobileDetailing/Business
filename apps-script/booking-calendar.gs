/**
 * Ant's Mobile Detailing: add website booking requests to Google Calendar.
 *
 * The website sends each booking here as it's submitted, and this script
 * creates an event in the calendar of the Google account that deploys it.
 * Setup steps are in README.md next to this file.
 */

const TIMEZONE = 'America/Chicago';   // Plainview, TX (Central time)
const CALENDAR_ID = 'primary';        // your main Google Calendar
const REMINDER_MINUTES = 60;          // phone reminder before each booking
const MAX_EVENTS_PER_HOUR = 30;       // simple spam guard

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    const date = String(body.date || '');
    const start = String(body.start || '');
    const end = String(body.end || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return reply({ ok: false, error: 'bad date' });
    const timed = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(end);

    // Spam guard: refuse a flood of requests within an hour
    const cache = CacheService.getScriptCache();
    const count = Number(cache.get('events') || 0);
    if (count >= MAX_EVENTS_PER_HOUR) return reply({ ok: false, error: 'too many requests' });
    cache.put('events', String(count + 1), 3600);

    const title = clip(body.title, 120) || 'Booking request';
    const options = {
      description: clip(body.details, 3000),
      location: clip(body.location, 300),
    };

    const calendar = CalendarApp.getCalendarById(CALENDAR_ID) || CalendarApp.getDefaultCalendar();
    let event;
    if (timed) {
      const from = Utilities.parseDate(start, TIMEZONE, "yyyy-MM-dd'T'HH:mm");
      const to = Utilities.parseDate(end, TIMEZONE, "yyyy-MM-dd'T'HH:mm");
      event = calendar.createEvent(title, from, to, options);
    } else {
      const day = Utilities.parseDate(date, TIMEZONE, 'yyyy-MM-dd');
      event = calendar.createAllDayEvent(title, day, options);
    }
    event.removeAllReminders();
    event.addPopupReminder(REMINDER_MINUTES);

    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

// Visiting the web app URL in a browser shows this, which confirms it's deployed
function doGet() {
  return reply({ ok: true, message: 'Booking calendar is running.' });
}

function clip(value, max) {
  return String(value || '').slice(0, max);
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Optional: run this once from the editor to check calendar access.
// It adds a test event tomorrow at 2pm; delete it afterwards.
function testCreateEvent() {
  const tomorrow = Utilities.formatDate(new Date(Date.now() + 86400000), TIMEZONE, 'yyyy-MM-dd');
  const result = doPost({ postData: { contents: JSON.stringify({
    date: tomorrow, start: tomorrow + 'T14:00', end: tomorrow + 'T17:00',
    title: 'Booking request: TEST — delete me', details: 'Test event from the booking script.', location: 'Plainview, TX',
  }) } });
  Logger.log(result.getContent());
}
