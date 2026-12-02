// Booking requests are emailed through FormSubmit (formsubmit.co), a free
// service for static sites. The very first request triggers an activation
// email to this address: click "Activate" in it once, and every request
// after that is delivered.
const BOOKING_EMAIL = 'villarrealanthony42@gmail.com';
const ENDPOINT = `https://formsubmit.co/ajax/${BOOKING_EMAIL}`;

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

// "Book this" links on the service cards preselect that service
document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    serviceSelect.value = link.dataset.service;
  });
});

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

  const data = Object.fromEntries(new FormData(form));
  if (data._honey) return; // bot

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Sending…';

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...data,
        _subject: `New booking request: ${data.Service} on ${data['Preferred date']}`,
        _template: 'table',
        _captcha: 'false',
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || String(result.success) === 'false') throw new Error(result.message || response.statusText);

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
