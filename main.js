// Booking requests are emailed through FormSubmit (formsubmit.co), a free
// service for static sites. The very first request triggers an activation
// email to this address: click "Activate" in it once, and every request
// after that is delivered.
const BOOKING_EMAIL = 'villarrealanthony42@gmail.com';
const ENDPOINT = `https://formsubmit.co/ajax/${BOOKING_EMAIL}`;

// Google Calendar: paste the web app URL of the Apps Script in
// apps-script/booking-calendar.gs here (setup steps: apps-script/README.md).
// While it's empty, bookings still arrive by email with an "Add to Google
// Calendar" link.
const CALENDAR_WEBHOOK = '';
const TIMEZONE = 'America/Chicago';

// Hours for each "Preferred time" choice (24-hour clock, Central time).
// "Flexible" has no hours, so it becomes an all-day event.
const TIME_WINDOWS = [
  [/^Afternoon/, 14, 17],
  [/^Morning/, 8, 11],
  [/^Midday/, 11, 14],
  [/^Evening/, 17, 20],
  [/^Late night/, 20, 23],
];

function bookingWindow(dateStr, timeLabel) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return null;
  const w = TIME_WINDOWS.find(([re]) => re.test(timeLabel || ''));
  if (!w) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return { start: `${dateStr}T${pad(w[1])}:00`, end: `${dateStr}T${pad(w[2])}:00` };
}

function bookingTitle(data) {
  return `Booking request: ${(data.Service || '').split(' — ')[0]} — ${data.Name || ''}`.trim();
}

function bookingDetails(data) {
  const fields = ['Name', 'Phone', 'email', 'Vehicle', 'Vehicle type', 'Service', 'Add-ons', 'Estimated total',
    'Preferred time', 'Last detail date', 'Location', 'Notes'];
  return fields
    .filter((k) => data[k])
    .map((k) => `${k === 'email' ? 'Email' : k}: ${data[k]}`)
    .join('\n');
}

// A link that opens Google Calendar with the booking filled in
function calendarLink(data, win) {
  const compact = (s) => s.replace(/[-:]/g, '');
  let dates;
  if (win) {
    dates = `${compact(win.start)}00/${compact(win.end)}00`;
  } else {
    const [y, m, d] = data['Preferred date'].split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
    dates = `${compact(data['Preferred date'])}/${compact(next)}`;
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: bookingTitle(data), dates, ctz: TIMEZONE,
    details: bookingDetails(data), location: data.Location || '',
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

document.getElementById('year').textContent = new Date().getFullYear();

const form = document.getElementById('booking-form');
const sent = document.getElementById('booking-sent');
const errorBox = document.getElementById('form-error');
const serviceSelect = document.getElementById('service-select');
const dateInput = document.getElementById('date-input');

// No booking dates in the past
const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
dateInput.min = today.toISOString().slice(0, 10);

// Package picker: selecting a package updates the summary card and the booking form
const packages = [...document.querySelectorAll('.package')];
const lastDetailWrap = document.getElementById('last-detail-wrap');
const lastDetailInput = document.getElementById('last-detail');
const maintNote = document.getElementById('maint-note');

const addons = [...document.querySelectorAll('.addon input')];
const sumName = document.getElementById('sum-name');
const sumPrice = document.getElementById('sum-price');
const sumAddons = document.getElementById('sum-addons');
const sumEmpty = document.getElementById('sum-empty');
const sumTotal = document.getElementById('sum-total');
const addonsField = document.getElementById('addons-field');
const estimateField = document.getElementById('estimate-field');
const formAddonsText = document.getElementById('form-addons-text');
let currentPackage = null;

const money = (lo, hi) => (lo === hi ? `$${lo}` : `$${lo}–$${hi}`);

// Recalculate the estimate card and the hidden booking-form fields
function updateEstimate() {
  const pkg = currentPackage;
  const chosen = addons.filter((a) => a.checked);
  let lo = 0;
  let hi = 0;
  sumAddons.replaceChildren(...chosen.map((a) => {
    const min = Number(a.dataset.min);
    const max = Number(a.dataset.max);
    lo += min;
    hi += max;
    const li = document.createElement('li');
    const name = document.createElement('span');
    const price = document.createElement('span');
    name.textContent = a.value;
    price.textContent = `+${money(min, max)}`;
    li.append(name, price);
    return li;
  }));
  sumEmpty.hidden = chosen.length > 0;

  sumName.textContent = pkg.dataset.name;
  sumPrice.textContent = pkg.dataset.price;
  let total;
  if (pkg.dataset.amount) {
    const base = Number(pkg.dataset.amount);
    const baseMax = Number(pkg.dataset.amountMax || pkg.dataset.amount);
    total = money(base + lo, baseMax + hi);
  } else {
    total = chosen.length ? `Quote + ${money(lo, hi)}` : 'Quote';
  }
  sumTotal.textContent = total;

  const list = chosen.length ? chosen.map((a) => a.value).join(', ') : 'None';
  addonsField.value = list;
  formAddonsText.textContent = list;
  estimateField.value = total;
}

// Maintenance package needs the date of the last detail
const isMaintenance = () => serviceSelect.value.startsWith('Maintenance');
function syncMaintenance() {
  const on = isMaintenance();
  lastDetailWrap.hidden = !on;
  maintNote.hidden = !on;
  lastDetailInput.required = on;
  if (!on) lastDetailInput.removeAttribute('aria-invalid');
}
lastDetailInput.max = today.toISOString().slice(0, 10);

function selectPackage(pkg) {
  currentPackage = pkg;
  packages.forEach((p) => {
    p.setAttribute('aria-checked', String(p === pkg));
    p.tabIndex = p === pkg ? 0 : -1;
  });
  serviceSelect.value = pkg.dataset.service;
  syncMaintenance();
  updateEstimate();
}
addons.forEach((a) => a.addEventListener('change', updateEstimate));
packages.forEach((pkg) => {
  pkg.addEventListener('click', () => selectPackage(pkg));
  // Arrow keys move between packages, like native radio buttons
  pkg.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const shown = packages.filter((p) => !p.hidden);
    const at = shown.indexOf(pkg);
    const next = shown[(at + step + shown.length) % shown.length];
    selectPackage(next);
    next.focus();
  });
});
selectPackage(packages.find((p) => p.getAttribute('aria-checked') === 'true') || packages[0]);

// Keep the picker in sync if someone changes the service in the form directly
serviceSelect.addEventListener('change', () => {
  const match = packages.find((p) => p.dataset.service === serviceSelect.value);
  if (match) selectPackage(match);
});

// Highlight today's row in the hours table
const todayRow = document.querySelector(`.hours tr[data-day="${new Date().getDay()}"]`);
if (todayRow) todayRow.classList.add('today');

function showError(html) {
  errorBox.innerHTML = html;
  errorBox.hidden = false;
}

form.addEventListener('input', (event) => {
  if (event.target.checkValidity()) event.target.removeAttribute('aria-invalid');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.hidden = true;

  const invalid = [...form.elements].filter((el) => el.willValidate && !el.checkValidity());
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  if (invalid.length) {
    invalid.forEach((el) => el.setAttribute('aria-invalid', 'true'));
    showError('Please fill in the highlighted fields.');
    invalid[0].focus();
    return;
  }

  // Maintenance: the visit has to fall within 2 months of the last detail
  if (isMaintenance()) {
    const last = new Date(lastDetailInput.value + 'T00:00:00');
    const visit = new Date(dateInput.value + 'T00:00:00');
    const limit = new Date(last);
    limit.setMonth(limit.getMonth() + 2);
    if (visit > limit) {
      lastDetailInput.setAttribute('aria-invalid', 'true');
      dateInput.setAttribute('aria-invalid', 'true');
      const by = limit.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
      showError(`The maintenance package has to be booked within 2 months of your last detail, so by ${by}. Pick an earlier date or choose another package.`);
      dateInput.focus();
      return;
    }
  }

  const data = Object.fromEntries(new FormData(form));
  if (data._honey) return; // bot
  delete data._honey;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Sending…';

  const win = bookingWindow(data['Preferred date'], data['Preferred time']);

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...data,
        'Add to Google Calendar': calendarLink(data, win),
        _subject: `New booking request: ${data.Service}${data['Add-ons'] !== 'None' ? ' + add-ons' : ''} on ${data['Preferred date']}`,
        _template: 'table',
        _captcha: 'false',
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || String(result.success) === 'false') throw new Error(result.message || response.statusText);

    // Best effort: add the booking to Google Calendar. The email above is the
    // record, so a calendar hiccup never blocks the customer.
    if (CALENDAR_WEBHOOK) {
      fetch(CALENDAR_WEBHOOK, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({
          date: data['Preferred date'],
          start: win ? win.start : '',
          end: win ? win.end : '',
          title: bookingTitle(data),
          details: bookingDetails(data),
          location: data.Location || '',
        }),
      }).catch(() => {});
    }

    form.hidden = true;
    sent.hidden = false;
    sent.focus();
  } catch (err) {
    showError('Sorry, your request didn’t go through. Please call or text <a href="tel:+18062926554">(806) 292-6554</a> and we’ll get you booked.');
    button.disabled = false;
    button.textContent = 'Request booking';
  }
});

// Gallery videos: play silently while on screen, unless the visitor prefers reduced motion
const videos = document.querySelectorAll('.tile video');
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
  videos.forEach((video) => { video.controls = true; });
} else {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => { target.controls = true; });
      else target.pause();
    });
  }, { threshold: 0.4 });
  videos.forEach((video) => observer.observe(video));
}
