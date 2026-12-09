const venue = 'THE THARAVADU MANE, Byalkere Rd, Yelahanka, Bengaluru, Jarakbandekaval, Karnataka – 560089';
const title = 'Nikhil & Akhila - Wedding Reception';
const startUtc = '20270226T130000Z';

const calendarUrl = new URL('https://calendar.google.com/calendar/render');
calendarUrl.searchParams.set('action', 'TEMPLATE');
calendarUrl.searchParams.set('text', title);
calendarUrl.searchParams.set('dates', `${startUtc}/${startUtc}`);
calendarUrl.searchParams.set('location', venue);
document.querySelector('#google-calendar').href = calendarUrl.toString();

document.querySelector('#download-calendar').addEventListener('click', () => {
  const escapeIcs = (value) => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const foldIcs = (line) => {
    const encoder = new TextEncoder();
    let result = '';
    let bytes = 0;
    for (const character of line) {
      const length = encoder.encode(character).length;
      if (bytes + length > 75) {
        result += '\r\n ';
        bytes = 1;
      }
      result += character;
      bytes += length;
    }
    return result;
  };
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wedding Reception//Invitation//EN',
    'BEGIN:VEVENT',
    'UID:nikhil-akhila-20270226@wedding-invitation',
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART:${startUtc}`,
    `SUMMARY:${escapeIcs(title)}`,
    `LOCATION:${escapeIcs(venue)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];
  const url = URL.createObjectURL(new Blob([`${lines.map(foldIcs).join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nikhil-akhila-reception.ics';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

async function copyText(text, feedback) {
  try {
    if (!navigator.clipboard || !window.isSecureContext) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
    feedback.textContent = 'Copied.';
  } catch {
    feedback.textContent = 'Could not copy. Please select and copy the text manually.';
  }
}

document.querySelector('#copy-address').addEventListener('click', () => {
  copyText(venue, document.querySelector('#address-feedback'));
});

document.querySelector('#copy-page').addEventListener('click', () => {
  const feedback = document.querySelector('#page-feedback');
  if (!['http:', 'https:'].includes(window.location.protocol)) {
    feedback.textContent = 'Publish this page before sharing its link.';
    return;
  }
  copyText(window.location.href.split('#')[0], feedback);
});

const form = document.querySelector('#rsvp-form');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const feedback = document.querySelector('#rsvp-feedback');
  const name = data.get('name').trim();
  if (!name) {
    form.elements.name.setCustomValidity('Please enter your name.');
    form.elements.name.reportValidity();
    return;
  }
  if (!['http:', 'https:'].includes(window.location.protocol)) {
    feedback.textContent = 'Please open the deployed invitation to submit your RSVP.';
    return;
  }
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  feedback.textContent = 'Submitting your response...';
  try {
    const response = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        guests: Number(data.get('guests')),
        attendance: data.get('attendance'),
        message: data.get('message').trim()
      })
    });
    if (!response.ok) {
      feedback.textContent = 'Your RSVP could not be saved. Please try again later.';
      return;
    }
    form.reset();
    feedback.textContent = 'Thank you! Your RSVP has been received.';
  } catch {
    feedback.textContent = 'We could not confirm your RSVP. Please check with the hosts before trying again.';
  } finally {
    submitButton.disabled = false;
  }
});
form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));

if (window.matchMedia('(max-width: 700px)').matches) {
  document.querySelector('#transcript').open = true;
}

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js-motion');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
}
