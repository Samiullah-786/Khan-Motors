const $ = id => document.getElementById(id);
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let auth, db, currentUser = null, profile = null, rows = [], state = { descriptions: [], receipts: [] }, activeReceipt = null;
let sharedDescriptions = [];
const DESCRIPTIONS_PER_PAGE = 30;
let descriptionPage = 1;
const STORE_KEY = "khanMotorsStore_v1";
const HIDDEN_DEFAULTS_KEY = "khanMotorsHiddenDefaultDescriptions_v1";
const DEFAULT_OVERRIDES_KEY = "khanMotorsDefaultDescriptionOverrides_v1";
let secondaryApp = null;
const DEFAULT_DESCRIPTIONS = [
  "Steering Box Bolt Suzuki Pick Up SB-8836",
  "Complaint Bracket Suzuki Pick Up GC-551",
  "Complaint Set Suzuki Pickup JT-441",
  "Steering Box Repairing",
  "Leaf Spring Bracket Suzuki Pick Up BT112",
  "Cross Joint Suzuki Pickup CY-115",
  "Shock Repairing Suzuki Pickup",
  "Shock Valve New Suzuki Pickup SVN901",
  "Shock Glassy Boot Suzuki Pickup SGB902",
  "Shock Mounting Suzuki Pickup SCG-5541",
  "Strut Repairing Suzuki Pickup SGC-586"
];

function toast(message) { $("toast").textContent = message; $("toast").classList.add("show"); setTimeout(() => $("toast").classList.remove("show"), 3000) }
function showLogin(error = "") { $("authView").classList.remove("hidden"); $("appView").classList.add("hidden"); $("loginError").textContent = error; }
function showApp() { $("authView").classList.add("hidden"); $("appView").classList.remove("hidden"); $("whoami").textContent = `${profile.name || currentUser.email} · ${profile.role}`; $("adminNav").classList.toggle("hidden", profile.role !== "admin"); }
function loadLocal() {
  try { state = JSON.parse(localStorage.getItem(STORE_KEY)) || { descriptions: [], receipts: [] } }
  catch { state = { descriptions: [], receipts: [] } }
  if (!Array.isArray(state.descriptions)) state.descriptions = [];
  if (!Array.isArray(state.receipts)) state.receipts = [];
  const hiddenDefaults = JSON.parse(localStorage.getItem(HIDDEN_DEFAULTS_KEY) || "[]");
  const defaultOverrides = JSON.parse(localStorage.getItem(DEFAULT_OVERRIDES_KEY) || "{}");
  DEFAULT_DESCRIPTIONS.forEach(original => {
    if (hiddenDefaults.some(x => x.toLowerCase() === original.toLowerCase())) return;
    const displayed = defaultOverrides[original] || original;
    if (!state.descriptions.some(x => x.toLowerCase() === displayed.toLowerCase())) state.descriptions.push(displayed);
  });
  saveLocal();
}
function saveLocal() { localStorage.setItem(STORE_KEY, JSON.stringify(state)) }
function addRow(x = {}) { rows.push({ description: x.description || "", quantity: x.quantity ?? "", price: x.price ?? "" }); drawRows() }
function updateBillingTotals() {
  const subtotal = rows.reduce((a, x) => a + Number(x.quantity || 0) * Number(x.price || 0), 0);
  const advance = Math.max(0, Number($("advanceAmount").value || 0));
  const due = Math.max(0, subtotal - advance);
  $("grand").textContent = money(subtotal);
  if ($("billingAdvance")) $("billingAdvance").textContent = money(advance);
  if ($("billingDue")) $("billingDue").textContent = money(due);
}
function drawRows() {
  $("rows").innerHTML = rows.map((x, i) => `<tr><td>${i + 1}</td><td><input class="field" list="descriptions" data-i="${i}" data-f="description" placeholder="Part description" value="${esc(x.description)}"></td><td><input class="field num" type="number" min=".01" step="any" data-i="${i}" data-f="quantity" value="${esc(x.quantity)}" placeholder="0"></td><td><input class="field num" type="number" min="0" step=".01" data-i="${i}" data-f="price" value="${esc(x.price)}" placeholder="0.00"></td><td class="lineTotal">${money(Number(x.quantity || 0) * Number(x.price || 0))}</td><td><button class="remove" data-r="${i}" aria-label="Remove item">×</button></td></tr>`).join("");
  $("count").textContent = rows.length + " items";
  updateBillingTotals();
}
function updateDashboardStats() {
  const receipts = Array.isArray(state.receipts) ? state.receipts : [];
  const descriptions = [...new Set([...(state.descriptions || []), ...sharedDescriptions.map(x => x.text)])];
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  let monthSales = 0, yearSales = 0, monthBills = 0, yearBills = 0;

  receipts.forEach(receipt => {
    const rawDate = receipt.billDate || receipt.createdAt;
    const date = rawDate instanceof Date ? rawDate : new Date(rawDate);
    if (Number.isNaN(date.getTime())) return;
    const amount = Number(receipt.subtotal ?? receipt.grandTotal ?? 0) || 0;
    if (date.getFullYear() === currentYear) {
      yearSales += amount;
      yearBills++;
      if (date.getMonth() === currentMonth) { monthSales += amount; monthBills++; }
    }
  });

  if ($("statDescriptions")) $("statDescriptions").textContent = descriptions.length.toLocaleString("en-PK");
  if ($("statBills")) $("statBills").textContent = receipts.length.toLocaleString("en-PK");
  if ($("statMonthSales")) $("statMonthSales").textContent = money(monthSales);
  if ($("statYearSales")) $("statYearSales").textContent = money(yearSales);
  if ($("statMonthBills")) $("statMonthBills").textContent = `${monthBills} invoice${monthBills === 1 ? "" : "s"} this month`;
  if ($("statYearBills")) $("statYearBills").textContent = `${yearBills} invoice${yearBills === 1 ? "" : "s"} this year`;
}

function renderDescriptions() {
  const sorted = [...new Set(state.descriptions)].sort((a, b) => a.localeCompare(b));
  const totalPages = Math.max(1, Math.ceil(sorted.length / DESCRIPTIONS_PER_PAGE));
  descriptionPage = Math.min(Math.max(1, descriptionPage), totalPages);
  $("descriptions").innerHTML = sorted.map(x => `<option value="${esc(x)}">`).join("");
  if (!$("descriptionList")) return;
  if (!sorted.length) {
    $("descriptionList").innerHTML = "No descriptions added yet.";
    $("descriptionPagination").innerHTML = "";
    return;
  }
  const startIndex = (descriptionPage - 1) * DESCRIPTIONS_PER_PAGE;
  const visibleDescriptions = sorted.slice(startIndex, startIndex + DESCRIPTIONS_PER_PAGE);
  $("descriptionList").innerHTML = visibleDescriptions.map((d) => {
    const shared = sharedDescriptions.find(item => item.text.toLowerCase() === d.toLowerCase());
    const controls = shared
      ? `<button type="button" class="description-edit" data-edit-description="${esc(shared.id)}">Edit</button><button type="button" class="history-delete description-delete" data-delete-description="${esc(shared.id)}">Delete</button>`
      : `<button type="button" class="description-edit" data-edit-local-description="${esc(d)}">Edit</button><button type="button" class="history-delete description-delete" data-delete-local-description="${esc(d)}">Delete</button>`;
    return `<div class="staff-row description-row"><div class="description-copy"><b>${esc(d)}</b><small>Available in invoice description dropdown</small></div><div class="description-actions">${controls}</div></div>`;
  }).join("");
  const firstItem = startIndex + 1;
  const lastItem = Math.min(startIndex + DESCRIPTIONS_PER_PAGE, sorted.length);
  $("descriptionPagination").innerHTML = `
    <span class="pagination-summary">Showing ${firstItem}–${lastItem} of ${sorted.length}</span>
    <div class="pagination-controls">
      <button type="button" class="pagination-btn" data-description-page="prev" ${descriptionPage === 1 ? "disabled" : ""}>Previous</button>
      <span class="pagination-page">Page ${descriptionPage} of ${totalPages}</span>
      <button type="button" class="pagination-btn" data-description-page="next" ${descriptionPage === totalPages ? "disabled" : ""}>Next</button>
    </div>`;
}

function refresh() {
  updateDashboardStats();
  renderDescriptions();
  renderHistory($("billSearch").value || "");
}
async function loadSharedDescriptions() {
  try {
    const snap = await db.collection("descriptions").get();
    sharedDescriptions = [];
    snap.forEach(doc => {
      const value = (doc.data().text || "").trim();
      if (!value) return;
      sharedDescriptions.push({ id: doc.id, text: value });
      if (!state.descriptions.some(x => x.toLowerCase() === value.toLowerCase())) state.descriptions.push(value);
    });
    saveLocal(); refresh();
  } catch (e) {
    console.warn("Shared descriptions could not be loaded:", e.message);
    toast("Shared descriptions load nahi huin. Firestore rules check karein.");
  }
}
async function addDescription(event) {
  event.preventDefault();
  const value = $("newDescription").value.trim();
  if (!value) return;
  if (state.descriptions.some(x => x.toLowerCase() === value.toLowerCase())) {
    $("descriptionMessage").textContent = "Ye description pehle se maujood hai."; return;
  }
  $("addDescriptionBtn").disabled = true;
  $("descriptionMessage").textContent = "Saving description…";
  try {
    const docRef = await db.collection("descriptions").add({ text: value, createdAt: firebase.firestore.FieldValue.serverTimestamp(), createdBy: currentUser.uid });
    sharedDescriptions.push({ id: docRef.id, text: value });
    state.descriptions.push(value); saveLocal(); refresh(); $("addDescriptionForm").reset();
    $("descriptionMessage").textContent = "Description successfully added. Ab billing dropdown mein available hai.";
    toast("Description added successfully.");
  } catch (e) {
    $("descriptionMessage").textContent = "Save nahi ho saka: " + e.message;
  } finally { $("addDescriptionBtn").disabled = false; }
}
async function editDescription(descriptionId) {
  if (profile?.role !== "admin") return;
  const item = sharedDescriptions.find(x => x.id === descriptionId);
  if (!item) return;
  const updated = prompt("Edit description:", item.text);
  if (updated === null) return;
  const value = updated.trim();
  if (!value) { toast("Description khali nahi ho sakti."); return; }
  if (sharedDescriptions.some(x => x.id !== descriptionId && x.text.toLowerCase() === value.toLowerCase())) {
    toast("Ye description pehle se maujood hai."); return;
  }
  try {
    await db.collection("descriptions").doc(descriptionId).update({ text: value });
    const oldValue = item.text;
    item.text = value;
    if (!sharedDescriptions.some(x => x.id !== descriptionId && x.text.toLowerCase() === oldValue.toLowerCase())) {
      state.descriptions = state.descriptions.filter(x => x.toLowerCase() !== oldValue.toLowerCase());
    }
    if (!state.descriptions.some(x => x.toLowerCase() === value.toLowerCase())) state.descriptions.push(value);
    saveLocal(); refresh(); toast("Description updated successfully.");
  } catch (e) { toast("Edit nahi ho saka: " + e.message); }
}
async function deleteDescription(descriptionId) {
  if (profile?.role !== "admin") return;
  const item = sharedDescriptions.find(x => x.id === descriptionId);
  if (!item) return;
  if (!confirm(`Delete this description?\n\n${item.text}\n\nIt will be removed from the shared invoice dropdown.`)) return;
  try {
    await db.collection("descriptions").doc(descriptionId).delete();
    sharedDescriptions = sharedDescriptions.filter(x => x.id !== descriptionId);
    if (!sharedDescriptions.some(x => x.text.toLowerCase() === item.text.toLowerCase())) {
      state.descriptions = state.descriptions.filter(x => x.toLowerCase() !== item.text.toLowerCase());
    }
    saveLocal(); refresh(); toast("Description deleted successfully.");
  } catch (e) { toast("Delete nahi ho saka: " + e.message); }
}
function findDefaultOriginal(description) {
  const overrides = JSON.parse(localStorage.getItem(DEFAULT_OVERRIDES_KEY) || "{}");
  return DEFAULT_DESCRIPTIONS.find(original =>
    original.toLowerCase() === description.toLowerCase() ||
    String(overrides[original] || "").toLowerCase() === description.toLowerCase()
  ) || null;
}
function editLocalDescription(oldValue) {
  if (profile?.role !== "admin") return;
  const updated = prompt("Edit description:", oldValue);
  if (updated === null) return;
  const value = updated.trim();
  if (!value) { toast("Description khali nahi ho sakti."); return; }
  if (state.descriptions.some(x => x.toLowerCase() !== oldValue.toLowerCase() && x.toLowerCase() === value.toLowerCase())) {
    toast("Ye description pehle se maujood hai."); return;
  }
  const defaultOriginal = findDefaultOriginal(oldValue);
  state.descriptions = state.descriptions.filter(x => x.toLowerCase() !== oldValue.toLowerCase());
  state.descriptions.push(value);
  if (defaultOriginal) {
    const hidden = JSON.parse(localStorage.getItem(HIDDEN_DEFAULTS_KEY) || "[]");
    if (!hidden.some(x => x.toLowerCase() === defaultOriginal.toLowerCase())) hidden.push(defaultOriginal);
    const overrides = JSON.parse(localStorage.getItem(DEFAULT_OVERRIDES_KEY) || "{}");
    overrides[defaultOriginal] = value;
    localStorage.setItem(HIDDEN_DEFAULTS_KEY, JSON.stringify(hidden));
    localStorage.setItem(DEFAULT_OVERRIDES_KEY, JSON.stringify(overrides));
  }
  saveLocal(); refresh(); toast("Description updated successfully.");
}
function deleteLocalDescription(value) {
  if (profile?.role !== "admin") return;
  if (!confirm(`Delete this description?\n\n${value}`)) return;
  const defaultOriginal = findDefaultOriginal(value);
  state.descriptions = state.descriptions.filter(x => x.toLowerCase() !== value.toLowerCase());
  if (defaultOriginal) {
    const hidden = JSON.parse(localStorage.getItem(HIDDEN_DEFAULTS_KEY) || "[]");
    if (!hidden.some(x => x.toLowerCase() === defaultOriginal.toLowerCase())) hidden.push(defaultOriginal);
    const overrides = JSON.parse(localStorage.getItem(DEFAULT_OVERRIDES_KEY) || "{}");
    delete overrides[defaultOriginal];
    localStorage.setItem(HIDDEN_DEFAULTS_KEY, JSON.stringify(hidden));
    localStorage.setItem(DEFAULT_OVERRIDES_KEY, JSON.stringify(overrides));
  }
  saveLocal(); refresh(); toast("Description deleted successfully.");
}

function renderHistory(query = "") {
  const q = query.trim().toLowerCase();
  const bills = state.receipts.filter(r => !q || String(r.receiptNo || "").toLowerCase().includes(q) || (r.customerName || "").toLowerCase().includes(q) || (r.carNumber || "").toLowerCase().includes(q) || (r.items || []).some(i => (i.description || "").toLowerCase().includes(q)));
  $("history").innerHTML = bills.length ? bills.slice(0, 30).map(r => `<div class="historyItem" data-bill="${esc(r.receiptNo)}"><span class="history-info"><b>${esc(r.receiptNo)}</b><small>${new Date(r.createdAt).toLocaleString()}</small></span><span class="history-actions"><b>${money(r.grandTotal)}</b><button type="button" class="history-delete" data-delete-bill="${esc(r.receiptNo)}" aria-label="Delete ${esc(r.receiptNo)}" title="Delete this bill">Delete</button></span></div>`).join("") : "No matching bills.";
}
function deleteReceipt(receiptNo) {
  const index = state.receipts.findIndex(r => r.receiptNo === receiptNo);
  if (index < 0) return;
  const receipt = state.receipts[index];
  if (!confirm(`Delete ${receiptNo}? This bill will be permanently removed from this browser.`)) return;

  state.receipts.splice(index, 1);

  // Only roll the counter back when the deleted bill is the latest issued number.
  // Older/middle bills never change the counter, so existing numbers stay untouched.
  const deletedNumber = Number(String(receiptNo).replace(/^BILL-/i, ""));
  const nextNumber = Number(localStorage.getItem("khanMotorsBillCounter") || 1);
  const numberStillExists = state.receipts.some(r => r.receiptNo === receiptNo);

  // If every saved bill has been deleted, restart numbering from BILL-00001.
  if (state.receipts.length === 0) {
    localStorage.setItem("khanMotorsBillCounter", "1");
    toast("All bills deleted. Bill numbering has been reset to BILL-00001.");
  } else if (Number.isInteger(deletedNumber) && deletedNumber > 0 && deletedNumber === nextNumber - 1 && !numberStillExists) {
    // Only roll the counter back when the deleted bill is the latest issued number.
    localStorage.setItem("khanMotorsBillCounter", String(deletedNumber));
    toast(`${receiptNo} deleted. Its number is available for the next bill.`);
  } else {
    // Deleting an older/middle bill never changes the counter.
    toast(`${receiptNo} deleted. Bill numbering remains unchanged.`);
  }

  if (activeReceipt && activeReceipt.receiptNo === receiptNo) {
    activeReceipt = null;
    $("modal").classList.add("hidden");
  }
  saveLocal();
  refresh();
}
function localDateValue() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }
function formatBillDate(value) { if (!value) return ""; const [y, m, d] = value.split("-"); return `${d}/${m}/${y}` }
function createReceipt() {
  if (!rows.length || rows.some(x => !x.description.trim() || !Number.isFinite(Number(x.quantity)) || Number(x.quantity) <= 0 || !Number.isFinite(Number(x.price)) || Number(x.price) < 0 || x.price === "")) throw Error("Please complete all item fields.");
  const dateValue = $("billDate").value || localDateValue();
  const subtotal = +rows.reduce((a, x) => a + Number(x.quantity || 0) * Number(x.price || 0), 0).toFixed(2);
  const advance = Number($("advanceAmount").value || 0);
  if (!Number.isFinite(advance) || advance < 0) throw Error("Please enter a valid advance amount.");
  if (advance > subtotal) throw Error("Advance cannot be greater than invoice subtotal.");
  const counter = Number(localStorage.getItem("khanMotorsBillCounter") || 1);
  const items = rows.map(x => ({ description: x.description.trim(), quantity: Number(x.quantity), price: Number(x.price), total: +(Number(x.quantity) * Number(x.price)).toFixed(2) }));
  const receipt = { receiptNo: "BILL-" + String(counter).padStart(5, "0"), createdAt: new Date().toISOString(), billDate: dateValue, customerName: $("customerName").value.trim(), carNumber: $("carNumber").value.trim(), createdBy: currentUser.email, items, subtotal, advance: +advance.toFixed(2), grandTotal: +(subtotal - advance).toFixed(2), signatureName: $("signatureName").value.trim() };
  localStorage.setItem("khanMotorsBillCounter", String(counter + 1));
  items.forEach(i => { if (!state.descriptions.some(d => d.toLowerCase() === i.description.toLowerCase())) state.descriptions.push(i.description) });
  state.receipts.unshift(receipt); saveLocal(); return receipt;
}
function preview(r) {
  activeReceipt = r; $("receipt").className = "paper a4"; $("size").value = "a4";
  const brands = ["BMW", "Mercedes-Benz", "Volkswagen", "Lexus", "Hyundai", "KIA", "Toyota", "Suzuki", "Changan"];
  $("receipt").innerHTML = `
    <section class="invoice-header-container">
      <div class="invoice-header-row">
        <section class="contact-box"><h3>Contact Information</h3>
          <p><b>Naeemullah Khan</b><br><span class="contact-actions"><a href="tel:+923464660040" aria-label="Call Naeem"><img src="icons/phone-call.png" alt="">0346-4660040</a><a href="https://wa.me/923464660040" target="_blank" rel="noopener" aria-label="WhatsApp Naeem"><img src="icons/whatsapp.png" alt="">WhatsApp</a></span></p>
          <p><b>Bilal Khan</b><br><span class="contact-actions"><a href="tel:+923441009809" aria-label="Call Bilal"><img src="icons/phone-call.png" alt="">0344-1009809</a><a href="https://wa.me/923441009809" target="_blank" rel="noopener" aria-label="WhatsApp Bilal"><img src="icons/whatsapp.png" alt="">WhatsApp</a></span></p>
          <p class="email-line"><a href="mailto:bialkhan18.zkk@gmail.com"><img src="icons/email.png" alt="">bialkhan18.zkk@gmail.com</a></p>
        </section>
        <div class="brand-side brand-left"><div class="brand-icon-grid">
          <img src="icons/BMW.png" alt="BMW" title="BMW">
          <img src="icons/Changan.png" alt="Changan" title="Changan">
          <img src="icons/Forland.png" alt="Forland" title="Forland">
          <img src="icons/honda.png" alt="Honda" title="Honda">
          <img src="icons/Hyundai.png" alt="Hyundai" title="Hyundai">
          <img src="icons/kia.png" alt="Kia" title="Kia">
        </div></div>
        <div class="main-logo-wrap"><img class="car-monogram" src="icons/khan-car-monogram.png" alt="Khan Motors car monogram"><h2>KHAN MOTORS</h2><strong>AUTO REPAIRING WORKSHOP</strong></div>
        <div class="brand-side brand-right"><div class="brand-icon-grid">
          <img src="icons/lexux.png" alt="Lexus" title="Lexus">
          <img src="icons/Lexux.png" alt="Lexus" title="Lexus">
          <img src="icons/mazda.png" alt="Mazda" title="Mazda">
          <img src="icons/Mercedes.png" alt="Mercedes" title="Mercedes">
          <img src="icons/Suzuki.png" alt="Suzuki" title="Suzuki">
          <img src="icons/Toyota.png" alt="Toyota" title="Toyota">
          <img src="icons/byd.png" alt="BYD" title="BYD">
        </div></div>
        <section class="qr-box"><img src="location-qr.png" alt="Scan for Khan Motors location"><b>Scan for Location</b><small>Khan Motors</small></section>
      </div>
    </section>
    <div class="invoice-heading-row">
      <div class="invoice-meta bill-meta"><b>Bill No.</b><span>${esc(r.receiptNo)}</span></div>
      <section class="invoice-title"><h1>INVOICE</h1></section>
      <div class="invoice-meta date-meta"><b>Date</b><span>${esc(formatBillDate(r.billDate))}</span></div>
    </div>
    <div class="customer-details"><div><b>Customer / Car Name</b><span>${esc(r.customerName || " ")}</span></div><div><b>Car Number</b><span>${esc(r.carNumber || " ")}</span></div></div>
    <table class="invoice-table"><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${r.items.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.description)}</td><td>${x.quantity}</td><td>${money(x.price)}</td><td>${money(x.total)}</td></tr>`).join("")}</tbody></table>
    <div class="invoice-bottom"><div class="amount-summary"><div><span>Subtotal</span><b>${money(r.subtotal ?? r.items.reduce((a, x) => a + x.total, 0))}</b></div><div><span>Advance</span><b>${r.advance ? "− " + money(r.advance) : "—"}</b></div><div class="balance"><span>DUE AMOUNT</span><b>${money(r.grandTotal ?? Math.max(0, (r.subtotal || 0) - (r.advance || 0)))}</b></div></div><div class="signature-area"><div class="signature-name"><b>Receiver Name</b><span>${esc(r.signatureName || "")}</span></div><div class="signature-blank"><b>Signature</b><div></div></div></div>
    <div class="invoice-footer">Thank you for your business!<br><b>KHAN MOTORS · AUTO REPAIR SERVICE</b></div></div>`;
  $("modal").classList.remove("hidden");
}
function setTab(tab) {
  $("billingTab").classList.toggle("hidden", tab !== "billing");
  $("usersTab").classList.toggle("hidden", tab !== "users");
  $("descriptionsTab").classList.toggle("hidden", tab !== "descriptions");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  if (tab === "users" && profile.role === "admin") loadUsers();
  if (tab === "descriptions" && profile.role === "admin") refresh();
}
async function loadUsers() {
  $("userList").textContent = "Loading users…";
  try {
    const snap = await db.collection("users").get();
    const users = snap.docs.map(d => ({ uid: d.id, ...d.data() })).filter(u => u.role !== "admin");
    $("userList").innerHTML = users.length ? users.map(u => `<div class="staff-row"><div><b>${esc(u.name || "Staff")}</b><small>${esc(u.email || "")} · ${u.active ? "Active" : "Inactive"}</small></div><button class="${u.active ? "danger" : "light"}" data-toggle-user="${esc(u.uid)}" data-active="${u.active}">${u.active ? "Deactivate" : "Activate"}</button></div>`).join("") : "No staff accounts created yet.";
  } catch (e) { $("userList").textContent = "Could not load users: " + e.message }
}
async function createStaff(event) {
  event.preventDefault(); const name = $("newName").value.trim(), email = $("newEmail").value.trim(), password = $("newPassword").value;
  $("userMessage").textContent = "Creating account…";
  try {
    // A secondary Firebase app creates the account without signing the administrator out.
    if (!secondaryApp) secondaryApp = firebase.initializeApp(window.FIREBASE_CONFIG, "StaffProvisioning");
    const secondaryAuth = secondaryApp.auth();
    const credential = await secondaryAuth.createUserWithEmailAndPassword(email, password);
    await db.collection("users").doc(credential.user.uid).set({ name, email, role: "user", active: true, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    await secondaryAuth.signOut();
    $("createUserForm").reset(); $("userMessage").textContent = "User created. Share the login details securely.";
    toast("User account created."); loadUsers();
  } catch (e) { $("userMessage").textContent = e.message }
}
async function toggleUser(uid, active) {
  try { await db.collection("users").doc(uid).update({ active: !active }); toast(!active ? "User activated." : "User deactivated."); loadUsers() }
  catch (e) { toast("Could not update user: " + e.message) }
}
async function handleLogin(e) {
  e.preventDefault(); $("loginError").textContent = "";
  try { await auth.signInWithEmailAndPassword($("loginEmail").value.trim(), $("loginPassword").value) }
  catch (err) { $("loginError").textContent = "Login failed. Check your email and password." }
}
async function handleAuth(user) {
  if (!user) { currentUser = null; profile = null; showLogin(); return }
  try {
    const doc = await db.collection("users").doc(user.uid).get();
    if (!doc.exists || doc.data().active !== true) { await auth.signOut(); showLogin("Your account is not authorized. Contact the administrator."); return }
    currentUser = user; profile = doc.data(); loadLocal(); showApp(); refresh(); await loadSharedDescriptions(); rows = []; addRow(); addRow();
  } catch (e) { await auth.signOut(); showLogin("Unable to verify account. Check Firebase setup and internet connection."); }
}
function doPrint() { document.body.classList.remove("p80", "p58"); if ($("size").value === "80") document.body.classList.add("p80"); if ($("size").value === "58") document.body.classList.add("p58"); window.print() }

function init() {
  if (!window.FIREBASE_CONFIG || window.FIREBASE_CONFIG.apiKey === "PASTE_API_KEY" || !window.FIREBASE_CONFIG.projectId) { showLogin("Firebase setup required. Follow README before signing in."); return }
  try { firebase.initializeApp(window.FIREBASE_CONFIG); auth = firebase.auth(); db = firebase.firestore() }
  catch (e) { showLogin("Firebase configuration error: " + e.message); return }
  $("loginForm").addEventListener("submit", handleLogin);
  $("billDate").value = localDateValue();
  auth.onAuthStateChanged(handleAuth);
  $("logoutBtn").onclick = () => auth.signOut();
  $("rows").addEventListener("input", e => { const f = e.target.dataset.f; if (!f) return; const i = Number(e.target.dataset.i); rows[i][f] = e.target.value; const tr = e.target.closest("tr"); tr.querySelector(".lineTotal").textContent = money(Number(rows[i].quantity || 0) * Number(rows[i].price || 0)); updateBillingTotals() });
  $("advanceAmount").addEventListener("input", updateBillingTotals);
  $("rows").addEventListener("click", e => { if (e.target.dataset.r !== undefined) { rows.splice(Number(e.target.dataset.r), 1); drawRows() } });
  $("add").onclick = () => addRow(); $("new").onclick = () => { rows = []; $("customerName").value = ""; $("carNumber").value = ""; $("advanceAmount").value = ""; $("signatureName").value = ""; $("billDate").value = localDateValue(); addRow(); addRow() }; $("clear").onclick = () => { rows = []; addRow(); drawRows() };
  $("save").onclick = () => { try { const r = createReceipt(); refresh(); preview(r); toast("Invoice saved on this browser.") } catch (e) { toast(e.message) } };
  $("history").addEventListener("click", e => {
    const deleteButton = e.target.closest("[data-delete-bill]");
    if (deleteButton) { e.stopPropagation(); deleteReceipt(deleteButton.dataset.deleteBill); return; }
    const el = e.target.closest("[data-bill]");
    if (el) { const r = state.receipts.find(x => x.receiptNo === el.dataset.bill); if (r) preview(r) }
  });
  $("billSearch").addEventListener("input", e => renderHistory(e.target.value));
  $("close").onclick = () => $("modal").classList.add("hidden"); $("modal").onclick = e => { if (e.target.id === "modal") $("modal").classList.add("hidden") };
  $("size").onchange = e => $("receipt").className = "paper " + (e.target.value === "80" ? "w80" : e.target.value === "58" ? "w58" : "a4");
  $("print").onclick = doPrint; $("pdf").onclick = doPrint; window.onafterprint = () => document.body.classList.remove("p80", "p58");
  $("adminNav").addEventListener("click", e => { if (e.target.dataset.tab) setTab(e.target.dataset.tab) });
  $("createUserForm").addEventListener("submit", createStaff);
  $("addDescriptionForm").addEventListener("submit", addDescription);
  $("descriptionList").addEventListener("click", e => {
    const editButton = e.target.closest("[data-edit-description], [data-edit-local-description]");
    const deleteButton = e.target.closest("[data-delete-description], [data-delete-local-description]");
    if (editButton?.dataset.editDescription) editDescription(editButton.dataset.editDescription);
    else if (editButton?.dataset.editLocalDescription) editLocalDescription(editButton.dataset.editLocalDescription);
    if (deleteButton?.dataset.deleteDescription) deleteDescription(deleteButton.dataset.deleteDescription);
    else if (deleteButton?.dataset.deleteLocalDescription) deleteLocalDescription(deleteButton.dataset.deleteLocalDescription);
  });
  $("descriptionPagination").addEventListener("click", e => {
    const button = e.target.closest("[data-description-page]");
    if (!button || button.disabled) return;
    const totalPages = Math.max(1, Math.ceil(new Set(state.descriptions).size / DESCRIPTIONS_PER_PAGE));
    if (button.dataset.descriptionPage === "prev") descriptionPage = Math.max(1, descriptionPage - 1);
    if (button.dataset.descriptionPage === "next") descriptionPage = Math.min(totalPages, descriptionPage + 1);
    renderDescriptions();
  });
  $("userList").addEventListener("click", e => { const b = e.target.closest("[data-toggle-user]"); if (b) toggleUser(b.dataset.toggleUser, b.dataset.active === "true") });
}
document.addEventListener("DOMContentLoaded", init);
