# FocusFit
A study and exercise coach that runs in your browser and uses your webcam.

Live: https://jashanbhasin-hub.github.io/focusfit/

## Features
- Focus score and distraction counter
- Phone, looking-away, posture and tiredness warnings
- Blink counter and 20-minute eye breaks
- Squat and push-up counter
- Streaks, badges and a shareable progress card

## Built with
HTML, CSS, JavaScript and MediaPipe

## Run on your computer
Double-click `start.bat` (needs Python and internet) and keep that window open.

## Google sign-in (optional)
1. In Google Cloud Console, create an OAuth client ID for a web application.
2. Add `http://localhost`, `http://localhost:8000` and `https://jashanbhasin-hub.github.io` as authorised JavaScript origins.
3. Paste the ID into `GOOGLE_CLIENT_ID` in `app.js`.

## Privacy and limits
Camera video is processed on your device and is not saved or uploaded. Accounts are stored only in your browser and are not secure logins. Detection is approximate and is not medical or exercise advice.

## How I built it
I designed the features, tested them with real use and built this with AI assistance.