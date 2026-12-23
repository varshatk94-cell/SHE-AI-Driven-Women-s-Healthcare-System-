# SHE-Care

SHE-Care is a responsive women's health dashboard built with HTML, CSS, and vanilla JavaScript. It brings cycle tracking, pregnancy education, appointment organization, and a personal profile together in one interface.

## Features

- Dashboard with cycle summary, daily insight, symptom quick-log, and upcoming appointment
- Cycle calendar with period logging, symptoms, recent cycles, and estimated next period
- Week-by-week and month-by-month pregnancy educational guides
- Antenatal appointment management, including adding, completing, and removing appointments
- Profile editing and a mobile-friendly layout

## Run locally

No package installation or build step is required. Open `index.html` in a browser, or serve the project folder locally. For example, with Python installed:

```powershell
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

## Data and privacy

The app stores its data in your browser's local storage on the current device. The login and account creation screens are a front-end demonstration, not secure authentication; there is no server or account synchronization. Clearing browser storage may remove saved data.

Pregnancy content is general educational information, not medical advice or a diagnosis. Consult a qualified clinician for personal care.

## Project files

- `index.html` — app layout and page content
- `styles.css` — styling and responsive layout
- `app.js` — app interactions and local data handling
- `SHE-Care_Project_Presentation.pptx` — project presentation
