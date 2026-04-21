# Snail Mail Chat Demo

Snail Mail is a local, client-side web application designed to mimic the quirks of the physical postal service. It serves as a testing ground for a chat/email hybrid where messages take days to arrive and are occasionally misdelivered.

## Features

- **Email Client Interface:** Minimalist UI focused exclusively on an Inbox.
- **Simulated Delays:** Mail takes a configurable number of days to arrive.
- **Misdelivery Engine:** Configurable chance that a letter is sent to a random user instead of the intended recipient.
- **Bounce Mechanics:** Mail sent to an invalid address will bounce back to the sender after the simulated delay.
- **"Sealed Letters":** You cannot preview mail in your inbox; you must open it to see the contents.
- **Time Travel:** A hidden Dev Tools panel allows you to artificially advance the internal clock to test delivery logic instantly.

## How to Run Locally

This project is built using Vanilla HTML, CSS, and JavaScript. There are no build steps or dependencies.

1. Clone this repository.
2. Open a terminal in the project directory.
3. Start a local web server. For example, using Python:
   ```bash
   python -m http.server 8000
   ```
4. Navigate to `http://localhost:8000` in your web browser.

## Project Structure

- `index.html`: The layout of the application, including the Inbox list, Read view, Compose view, and Settings modal.
- `index.css`: The premium styling and layout rules.
- `app.js`: The core logic. Handles state management via `localStorage`, the time-travel simulation engine, message routing, and rich-text composition.

## Context for AI Agents / Antigravity

If you are an AI agent assisting a developer with this codebase, please keep the following design intents in mind:

1. **No "Sent" Folder:** To strictly mimic physical mail, the UI does *not* have a Sent folder. Once a message is sent, the user has no record of it unless it bounces back or is replied to.
2. **No Automatic Misdelivery Flags:** If a user receives a misdelivered letter, the system should *not* flag it with warning banners or red text. It should appear exactly like a normal "Sealed Letter". The user only realizes it's misdelivered by opening it and reading the "To:" address.
3. **General "Return" Button:** All opened letters have a "Return" button, allowing users to return misdelivered mail.
4. **State Management:** The entire state (messages, config, simulated time) is stored in the browser's `localStorage` under the key `snailMailStateV2`.
5. **Cache Busting:** If you edit `app.js` or `index.css`, remember to increment the `?v=` parameter in `index.html` to prevent the browser from caching the old version!
