# Bookings → Google Calendar → your phone

When a customer books on the website, `booking-calendar.gs` adds the request to your Google Calendar. Google Calendar then shows it on your phone with a reminder an hour before.

Each event:

- Is titled like **Booking request: Full Detail — Mike G.**
- Covers the customer's time window: weekday afternoons are 2–5pm, weekend mornings 8–11am, midday 11am–2pm, evenings 5–8pm and late night 8–11pm, all Central time. A "Flexible" booking becomes an all-day event.
- Has the customer's address as the location, so you can tap it for directions.
- Lists the phone, vehicle, package, add-ons, estimate and notes in its description.

Bookings still arrive by email too. Every booking email has an **Add to Google Calendar** link, which also works before this setup is done.

## One-time setup (about 5 minutes)

1. On a computer, go to **script.google.com** while signed in to the Google account whose calendar you use. Click **New project**.
2. Delete the sample code, paste in everything from `booking-calendar.gs`, and click the save icon. Name the project "Booking calendar".
3. Click the gear icon (**Project Settings**) and set **Time zone** to *(GMT-06:00) Central Time - Chicago*.
4. Back in the editor, choose **testCreateEvent** in the function menu at the top and click **Run**. Google asks for permission to manage your calendar:
   - Click **Review permissions**, choose your account, then **Advanced** → **Go to Booking calendar (unsafe)** → **Allow**.
   - The "unsafe" warning appears because you wrote the script yourself rather than downloading it from Google's store.
   - A test event appears in your calendar tomorrow at 2pm. Delete it.
5. Click **Deploy** → **New deployment**. Click the gear next to "Select type" and choose **Web app**. Then set:
   - **Execute as:** Me
   - **Who has access:** Anyone
6. Click **Deploy** and copy the **Web app URL**. It starts with `https://script.google.com/macros/s/`.
7. Send that URL to Claude, or paste it into `main.js` as `CALENDAR_WEBHOOK`.

"Anyone" lets the website send bookings to the script. People can only add booking requests through it. They can't see or change your calendar.

## Getting it on your phone

- **Android:** Google Calendar shows it automatically if your phone is signed in to the same Google account.
- **iPhone:** either install the **Google Calendar** app and sign in, or go to **Settings → Calendar → Accounts → Add Account → Google**, sign in and turn on **Calendars**. The bookings then show in Apple's Calendar app too.
- Make sure notifications are on for your calendar app so the reminder pops up.

## Changing things later

- **Reminder time:** change `REMINDER_MINUTES` in the script.
- **Which calendar it uses:** change `CALENDAR_ID`. Find a calendar's ID in Google Calendar under Settings → that calendar → Integrate calendar.
- **After editing the script:** click **Deploy** → **Manage deployments** → the pencil icon → Version: **New version** → **Deploy**. The URL stays the same.
