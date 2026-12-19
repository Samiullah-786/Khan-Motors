Khan Motors updated source files
1) Keep index.html, style.css, app.js, firebase-config.js, khan-motor-logo.png and location-qr.png in the same project root.
2) Create/keep an icons folder beside them. The app.js references:
   phone-call.png, whatsapp.png, email.png, khan-car-monogram.png,
   BMW.png, Changan.png, Forland.png, honda.png, Hyundai.png, kia.png,
   lexus.png, mazda.png, Mercedes.png, Suzuki.png, Toyota.png
3) File names and uppercase/lowercase must match exactly.
4) Firebase config and Firestore rules from your existing project remain required.
5) Bills are stored in this browser's LocalStorage, not synced between devices.
