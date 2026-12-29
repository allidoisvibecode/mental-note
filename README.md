# Mental Note

A bubble-based note app for Windows (Electron). Notes are bubbles that stretch out of each other like a lava lamp, with reminders, images/videos, music-reactive backgrounds, and a settings panel.

## Run it
1. Install [Node.js](https://nodejs.org) (22.12 or newer)
2. `npm install`
3. `npm start` (the first start downloads Electron, so give it a minute)

## Build the Windows installer
`npm run dist` (or double-click `Install Mental Note.bat`). The installer appears in `dist/`.

## Your data
Notes, settings, and media are saved to `Documents\Mental Note` (not in this repo).
