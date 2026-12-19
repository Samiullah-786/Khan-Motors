# KHAN MOTORS — Static + Admin/User Login

Ye version GitHub Pages par static hosting ke liye tayyar kiya gaya hai. Frontend HTML, CSS aur JavaScript hai. Firebase Authentication login aur Firestore user authorization ke liye use hota hai. Bills aur item descriptions har browser ke `localStorage` mein rehte hain.

## Important limitations

- GitHub Pages ki website public URL par hoti hai. Login screen access ko Firebase se gate karti hai, lekin Pages site khud private hosting nahi hai.
- Firebase project free Spark plan par shuru kiya ja sakta hai, lekin quotas aur current plan limits Firebase console mein check karein.
- Bills browser-local hain: doosre laptop par woh bills/history nahi dikhenge. Browser data clear karne ya device kharab hone se local bills lost ho sakte hain. Regular backup/export feature abhi is starter version mein included nahi.
- User management admin-only hai. Admin user accounts create aur deactivate kar sakta hai. Firebase Auth account deletion/password reset is client-only version mein admin panel se implement nahi kiya gaya.
- Admin ke liye initial Firestore profile manually banana zaroori hai. Is project mein default admin password hardcode nahi hai.
- Firebase web config browser mein visible hota hai. Ye password/secret nahi hota; actual protection Firestore Security Rules aur Firebase Authentication se hoti hai. Service account/private keys kabhi website mein mat daalein.

## A. Firebase project setup

1. https://console.firebase.google.com/ open karein aur Google account se sign in karein.
2. **Add project** par click karein; project ka naam `Khan Motors` rakh sakte hain.
3. Project create hone ke baad **Build → Authentication → Get started** open karein.
4. **Sign-in method → Email/Password** enable karein.
5. Authentication ke **Users** tab mein **Add user** se apna main admin email aur strong password create karein.
6. **Build → Firestore Database → Create database** open karein. Start in production mode select karein. Region soch samajh kar choose karein; baad mein change karna mushkil ho sakta hai.
7. Firestore mein `users` naam ki collection manually create karein.
8. Authentication → Users mein apne admin user ka **UID** copy karein.
9. Firestore `users` collection mein document ka ID bilkul wahi UID rakhein.
10. Admin document mein ye fields add karein:
    - `name` (string): `Main Admin`
    - `email` (string): aapka admin email
    - `role` (string): `admin`
    - `active` (boolean): `true`
11. Firestore → Rules mein is folder ki `firestore.rules` file ka content paste karke **Publish** karein.

## B. Firebase web config

1. Firebase Console → Project settings (gear icon) → General.
2. Your apps section mein Web app (`</>`) add karein.
3. App nickname `Khan Motors Web` rakh kar register karein.
4. Firebase config snippet se `apiKey`, `authDomain`, `projectId`, `appId` copy karein.
5. Project ki `firebase-config.js` file open karein aur placeholders ko apni values se replace karein.
6. File save karein. Is file mein sirf Firebase web app config rakhein; private key ya service account JSON kabhi nahi.

## C. GitHub Pages par publish

1. GitHub par repository create karein, misal `khan-motors`.
2. Is folder ki files repository ke root mein upload karein:
   - `index.html`
   - `style.css`
   - `app.js`
   - `firebase-config.js`
   - `firestore.rules` (rules ko Firebase Console mein bhi publish karna zaroori hai)
3. GitHub repository → Settings → Pages.
4. Build and deployment mein **Deploy from a branch** select karein.
5. Branch `main`, folder `/(root)` select karein aur Save karein.
6. GitHub Pages jo URL de, usay open karein. Login se pehle Firebase setup complete hona chahiye.

## D. Admin se staff users banana

1. Admin email/password se login karein.
2. **User management** tab open karein.
3. Staff ka naam, email aur temporary password (kam az kam 6 characters) enter karein.
4. Create user par click karein.
5. Login details staff ko privately dein.
6. User account active rahega jab tak admin Deactivate na kare.

**Note:** Firebase Authentication mein Email/Password sign-up enabled rehta hai taake admin app se staff account create kar sake. Koi outsider khud Auth account bana bhi le, Firestore rules usay app ka data tab tak access nahi denge jab tak admin uska active user profile create na kare. Public self-registration UI maujood nahi.

## E. Bills aur browser history

- Bill save hone par data usi browser ke localStorage mein save hota hai.
- Same browser/device par baad mein login karne par local history wapas milti hai.
- Incognito/private window, browser data clear karna, ya doosra device use karna alag storage hai.
- Regular backup zaroor rakhein. Is starter build mein bill data cloud par sync nahi hota.

## Troubleshooting

- **Firebase setup required:** `firebase-config.js` mein sahi config paste karein.
- **Login failed:** Email/password aur Firebase Authentication Email/Password provider check karein.
- **Not authorized:** Firestore `users/{UID}` admin document ka ID, `role=admin` aur `active=true` verify karein.
- **Missing or insufficient permissions:** Firestore rules publish karein aur user profile document check karein.
- **Page changes not showing:** GitHub Pages deploy complete hone dein, phir hard refresh (`Ctrl+F5`) karein.

## Security reminder

GitHub Pages public static hosting hai. Login system Firebase Authentication aur Firestore rules se data operations protect karta hai; ye website URL ko private nahi banata. Agar sirf invited logon ko website tak pohanch deni hai, to Cloudflare Access ya kisi authenticated hosting/proxy ki additional layer chahiye.

## Invoice Upgrade (18 Dec 2026)

Updated files include the Auto Repair login/header logo, invoice customer/car details, manual invoice date, location QR code, advance deduction, optional printed signature name and blank handwritten signature area. The invoice contact block uses the supplied numbers and email. Nine vehicle brands are shown as compact name badges.

**Important when updating an already-configured live project:** keep your existing `firebase-config.js` file (the one containing your real Firebase values) and do not replace it with the placeholder copy from this ZIP. Also keep your existing Firestore rules unless you intentionally need to update them. Replace `index.html`, `style.css`, and `app.js`, and upload the new image assets `khan-motor-logo.png` and `location-qr.png` to the same root folder. Existing LocalStorage bill history remains in the browser, but take a backup before replacing files.

The map QR points to the Google Maps location link supplied by the owner. Bill history is still local to each browser/device; it is not synced between computers.
