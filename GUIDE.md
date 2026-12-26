# Lesson 1: run and install Drash

## The stack (tools) and why
HTML (screens), CSS (looks), JavaScript (actions), IndexedDB (database on the device). It is a PWA: a website that installs like an app and works offline. Free, no build step, one code base for Android and Windows.

## Folder
drash/
  index.html     the page
  style.css      colours and layout, light and dark
  db.js          saving and loading
  app.js         screens, calculations, buttons
  sw.js          offline support
  manifest.json  app name and icon for installing
  icon-192.png, icon-512.png   placeholder logo

You do not need to paste any code: unzip and the files are ready.

## Install on your laptop
1. Google Chrome.
2. VS Code (code.visualstudio.com) to read and edit files.
3. Python (python.org). Tick "Add python.exe to PATH".

## Run it
1. Right-click drash.zip > Extract All.
2. In VS Code: File > Open Folder > drash. Then Terminal > New Terminal.
3. Type:  python -m http.server 8000
4. Open http://localhost:8000 in Chrome. Ctrl+C stops it.

## Put it on your phone
1. Go to app.netlify.com/drop, make a free account, drag in the drash folder.
2. Open the https link in Chrome on your Samsung.
3. Menu (three dots) > Add to Home screen > Install.
4. Open it once, then turn on airplane mode and open it again to test offline.

## Make an APK
1. Go to pwabuilder.com and paste your Netlify link.
2. Package for stores > Android > download. Unzip and copy the .apk to your phone.
3. Keep the signing key file and its password safe. You need them for updates.
The APK still uses your web link, so keep that site online.

## Test checklist
- Add a product (buy 1000, sell 1500, quantity 10).
- Sell 2. Stock shows 8, sales 3000, gross profit 1000.
- Sell 1 on credit, then record a repayment.
- Add an expense and check net profit.
- Download a backup, then restore it.

## Important
- Records stay on each device. Phone and laptop do not sync.
- Clearing browser data or changing the web link loses access to records. Back up often.
- One product per sale for now.
- If something breaks: in Chrome press F12 > Console, and send me the red error text.
