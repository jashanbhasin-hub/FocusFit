# FocusFit
Study and exercise coach that runs in the browser: blink, sleepiness and posture alerts, eye breaks, and a squat and push-up counter. Video never leaves your computer.

## Run
Double-click `start.bat` (needs Python and internet), then keep that window open.

## Google sign-in (optional)
1. Go to console.cloud.google.com, create a project and set up the OAuth consent screen.
2. Create an OAuth client ID of type Web application.
3. Add authorised JavaScript origins `http://localhost` and `http://localhost:8000`.
4. Paste the client ID into `GOOGLE_CLIENT_ID` at the top of `app.js`.

## Limits
Accounts are stored only in this browser and are not real server security. Detection is approximate and not medical advice.
Built with help from AI.
