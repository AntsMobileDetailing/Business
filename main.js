// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// Booking form: there's no backend, so the request is handed to the visitor's
// email app (prefilled), then the form is swapped for the confirmation panel.
const form = document.getElementById('booking-form');
const sent = document.getElementById('booking-sent');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const body = [
    `Name: ${data.get('name')}`,
    `Phone: ${data.get('phone')}`,
    `Vehicle: ${data.get('vehicle')}`,
    `Service: ${data.get('service')}`,
    `Town / notes: ${data.get('notes') || '-'}`,
  ].join('\n');

  const subject = `Detail request — ${data.get('service')}`;
  window.location.href =
    `mailto:villarrealanthony42@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  form.hidden = true;
  sent.hidden = false;
  sent.focus?.();
});
