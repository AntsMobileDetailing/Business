# Ant's Mobile Detailing

Website for Ant's Mobile Detailing in Plainview, Texas.

It's a static site with no build step:

- `index.html`: the page
- `styles.css`: the styling. Change `--accent` at the top to switch the accent color.
- `main.js`: booking form and gallery video behavior
- `media/`: photos, videos and logos

## Booking form

Booking requests are emailed to villarrealanthony42@gmail.com through [FormSubmit](https://formsubmit.co), a free form service for static sites. **The first request ever submitted sends an activation email to that address. Click "Activate Form" in it once**, and every request after that arrives as a normal email. To change where requests go, edit `BOOKING_EMAIL` at the top of `main.js`.

To preview it, open `index.html` in a browser. To publish it, any static host works, such as GitHub Pages (Settings → Pages → deploy from the `main` branch).

## Bookings in Google Calendar

Each booking email has an **Add to Google Calendar** link. To have bookings land in your calendar, and on your phone, automatically, follow the one-time setup in [`apps-script/README.md`](apps-script/README.md). Then put the web app URL it gives you into `CALENDAR_WEBHOOK` at the top of `main.js`.
