KHAN MOTORS - ALL AVAILABLE DESCRIPTIONS EDIT/DELETE UPDATE

WHAT CHANGED
- Every item shown in Available descriptions now has blue Edit and red Delete buttons.
- Descriptions stored in Firestore are edited/deleted in Firestore (shared for active users).
- Built-in default descriptions and browser-local descriptions are edited/deleted in this browser's localStorage.
- Deleted built-in defaults stay deleted after refreshing this browser.
- No index.html changes are required.

INSTALL
1. Back up your current app.js and style.css.
2. Replace app.js and style.css in your project with the two files in this ZIP.
3. Keep the Firestore Rules already updated/published to allow active admins to update/delete descriptions.
4. Commit/push the changed files to GitHub Pages.
5. Open the site and press Ctrl+Shift+R.

NOTE
Firestore descriptions are shared between users. Built-in/default and local-only descriptions are browser-local, so their edit/delete changes do not automatically sync to other devices.
