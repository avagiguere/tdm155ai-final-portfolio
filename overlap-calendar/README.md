# Overlap: a shared calendar for you and your friends

One week view where each person adds their own Google Calendars. A checkbox
next to each person (and each of their calendars) controls what shows.
You can also turn on shading for times when everyone checked is free.

Open `Index.html` in a browser to see a demo with example data.

## Set it up (about 10 minutes, once)

1. Go to <https://script.google.com> and click **New project**. Rename it **Overlap**.
2. Delete what's in `Code.gs` and paste in this folder's `Code.gs`.
3. Click **+** next to Files, choose **HTML**, name it `Index` (no extension), and paste in `Index.html`.
4. Optional: at the top of `Code.gs`, set `GROUP_CODE = 'something'`. Then friends must enter that code to open the page.
5. Click **Deploy → New deployment**, pick the gear and choose **Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone with a Google account (or "Anyone")
6. Click **Deploy** and approve the permissions. Google will warn that the app isn't verified because it's your own script. Click **Advanced → Go to Overlap**. The script needs "connect to an external service" so it can read the calendar links.
7. Open the **Web app URL**, add your calendars, then send that URL to your friends.

If you edit the code later, use **Deploy → Manage deployments → ✏️ → Version: New version** so the same URL keeps working.

## Adding a calendar

For each calendar you want to show (Classes, Work, Practice…):

1. In Google Calendar on a computer, go to **Settings** (gear icon).
2. Under **Settings for my calendars**, click that calendar.
3. In **Integrate calendar**, copy **Secret address in iCal format**.
4. In Overlap, click **Add a calendar**, choose your name (or "Someone new…"), enter your PIN, name the calendar and paste the link.

Choose **Just "Busy" blocks** for a calendar if friends should see when you're busy but not what you're doing.

## Privacy

- **Nobody can see that you did this.** Using a calendar's secret address doesn't add anyone to its "Shared with" list. People you've already shared the calendar with can't see the secret address, and nothing tells them it's being used.
- **Treat the secret address like a password.** Anyone who has it can read that calendar. To cut off access, click **Reset** next to the secret address in Google Calendar, then add the new link to Overlap.
- **Your friends never get your links.** The links are stored only in the script's settings on the deployer's Google account. Friends' browsers receive event times, and titles and locations unless you chose "Busy" only.
- **Some details are always removed** before data leaves the script: descriptions, guest lists, organizer emails, video-call links and reminders.
- **Calendars other people shared with you:** Google only gives a secret address to a calendar's owner (or someone with "manage sharing" access). Overlap is meant for your own calendars. Ask a calendar's owner before showing their calendar to anyone else.

## Good to know

- Calendars refresh every 10 minutes. Click **Refresh** to get the latest right away.
- PINs only control adding and removing calendars. Anyone with the page link (and the group code, if you set one) can view everything.
- To remove someone without their PIN: in the Apps Script editor, go to **Project Settings → Script Properties** and delete their `person_…` entry.
- **Harvard (Google Workspace) accounts:** If "Secret address in iCal format" doesn't appear, your school has turned it off. Use calendars on a personal Gmail account instead. If friends get an access error, deploy the script from a personal Gmail account.
