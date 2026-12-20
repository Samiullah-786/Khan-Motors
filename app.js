const $ = id => document.getElementById(id);
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let auth, db, currentUser = null, profile = null, rows = [], state = { descriptions: [], receipts: [] }, activeReceipt = null;
const STORE_KEY = "khanMotorsStore_v1";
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
  "Strut Repairing Suzuki Pickup SGC-586",

  "Crankshaft Grinding",
  "Main Line Setting",
  "Rod Checking",
  "Head Valve Fitting",
  "Cam Bush New",
  "Head Face",
  "Block Face",
  "Seat New",
  "Valve Seat New",
  "Sleeve New + Fitting",
  "Oil Pump Kit Fitting",
  "Head Bolt Suzuki Pickup Genuine SS7769",
  "Cylinder Bore Bush & Fitting",
  "Camshaft Cover Bush Fitting",
  "Door Window Regulator Assy Suzuki Pick Up DM415",
  "Door Glass Channel Suzuki Pick Up DC318",
  "Water Temperature Gauge Suzuki Pick Up WT502",
  "Fuel Tank Cap Euro 2 Suzuki Pick Up FC810",
  "Throttle Body Hose & Clamps Suzuki Pick Up TB605",
  "Throttle Body Intake Boot (Kuppa Rubber) Suzuki Pick Up TB712",
  "Shaft Cross (Universal Joint) Suzuki Pick Up SC740",
  "Brake Master Cylinder JPY Stingray MC718",
  "Rear Wheel Drum Genuine Stingray DR660",
  "Rear Brake Cylinder Right GPY Stingray RBSR512",
  "Rear Brake Cylinder Left GPY Stingray RBSL514",
  "Brake Shoe Set GPY Stingray BS108",
  "Brake Hardware Kit (Springs & Clips) GPY Stingray BH205",
  "Rear Axle Bearing GPY Stingray AB811",
  "Brake Oil Pipe GPY Stingray BOP308",
  "Wiper SuzukiPick Up WP120",
  "Wiper Blade Suzuki Pick Up WPB410",
  "Water Body Suzuki Pick Up WB505",
  "Wheel Bearing Front Suzuki Pick Up WBF302",
  "Front Wheel Bearing Cone Suzuki Pick Up FWBC208",
  "Wiper Motor Suzuki Pick Up WM615",
  "Wiper Motor Grip Suzuki Pick Up WMG802",
  "Wiper Rod Suzuki Pick Up WR319",

  "Piston Engine JPY Shineray A7 PE101",
  "Piston Rings TP Shineray A7 PR204",
  "Main Begins Set Japanese Shineray A7 MBS305",
  "Thrust Washer Shineray A7 TW402",
  "Oil Pump Kit Shineray A7 OPK508",
  "Oil Pump Assembly Shineray A7 OPA601",
  "Valve Set Shineray A7 VS705",
  "Valve Seal Shineray A7 VS712",
  "Gasket Kit Half Shineray A7 GKH803",
  "Gasket Kit Full Shineray A7 GKF804",
  "Engine Seal Set Shineray A7 ESS905",
  "Timing Seal Set Japanese Shineray A7 TSS910",
  "Main Seal Shineray A7 MS915",
  "Cam Seal Shineray A7 CS920",
  "Crank Seal Shineray A7 CRS925",
  "Timing Belt GPY / Japanese Shineray A7 TB930",
  "Timing Bearing GPY / Japanese Shineray A7 TB935",
  "Clutch Spring Shineray A7 CS940",
  "Fuel Pump Shineray A7 FP945",
  "Spark Plug Shineray A7 SP950",
  "Valve Guide Shineray A7 VG955",
  "Water Body / Water Pump Shineray A7 WP960",
  "Throttle Cable Shineray A7 TC965",
  "Fuel Filter Shineray A7 FF970",
  "Pump Filter Shineray A7 PF975",
  "Disc Pad Shineray A7 DP978",
  "Steering Assembly (Dandi Switch) Shineray A7 SA982",
  "Wiper Blade Shineray A7 WB985",
  "Clutch Cable Shineray A7 CC988",
  "Axle Cone Shineray A7 AC992",
  "Control Arm (Chimtay) Shineray A7 CA101",
  "Stabilizer Link / Z-Link (Catch Rod) Shineray A7 SL102",
  "D-Bush Shineray A7 DB103",
  "Stabilizer Bush / Dumper Bush Shineray A7 STB104",
  "Pitch Bush (Tie Rod Bush) Shineray A7 PB105",
  "Steering Rack Boot (Kangi Boot) Shineray A7 SRB106",
  "Steering Rack Repairing",
  "Steering Rack (Kangi Qabli Original) Shineray A7 SR108",
  "Strut / Shock Glass Boot Shineray A7 SGB109",
  "Shock Absorber New Shineray A7 SAN110",
  "Shock Absorber Repairing",
  "Shock Absorber Mount Set Shineray A7 SQ657",
  "Round Bush (Ganderi Bush / Gol Bush) Shineray A7 RB112",
  "Cross New Shineray A7 CN113",
  "Caliper Bush Shineray A7 CB114",
  "Caliper New Shineray A7 CN115",
  "Caliper Bolt Shineray A7 CBOL116",
  "Tie Rod End New Shineray A7 TRE117",
  "Ball Joint Repairing Shineray A7",
  "Wheel Hub / Spindle (Hub Sprocket) Shineray A7 WH119",
  "Boot Set / Ball Joint Boot (Shineray Boot Set) Shineray A7 BS120",
  "Bolts Shineray A7 JB121",
  "Rear Leaf Spring Bush (Kamani Bush) Shineray A7 KMB122",

  "Piston Japanese Suzuki Pickup PE101",
  "Piston Rings NPR Suzuki Pickup PR204",
  "Piston Rings TP Suzuki Pickup PR204",
  "Main Begins Set Japanese Suzuki Pickup MBS305",
  "Thrust Washer Suzuki Pickup TW402",
  "Oil Pump Kit Suzuki Pickup OPK508",
  "Oil Pump Assembly Suzuki Pickup OPA601",
  "Valve Set Suzuki Pickup VS705",
  "Valve Guide Suzuki Pickup VG955",
  "Valve Set + Valve Guide JPY Suzuki Pickup",
  "Valve Seal Suzuki Pickup VS712",
  "Piston Pin Suzuki Pickup PP801",
  "Relay & Grip Suzuki Pick Up RG305",
  "Grip Sensor JF Type Suzuki Pick Up RG305",
  "Tappet Cover Gasket Suzuki Pick Up TG408",
  "Radiator Service & Leakage Repair",
  "Radiator Cap Suzuki Pick Up RC950",
  "Speedometer Cable Suzuki Pick Up SC190",
  "Starter Body / Solenoid Housing Suzuki Pick Up SB402",
  "Starter Motor (Self) Suzuki Pick Up SM800",
  "Self Starter Service / Overhaul Body",
  "Thermostat Valve Suzuki Pick Up TV220",
  "Starter Gear Self (Pinion) Suzuki Pick Up SG718",
  "Remote cell Suzuki Pick Up RG210",
  "Silencer Rubber / Mounting Suzuki Pick Pickup SR805",
  "Silencer Washer Suzuki Pick Up SW112",
  "Silencer Muffler (Dholki) Suzuki Pick Up SM515",
  "Exhaust Pipe Flange Suzuki Pick Up SF320",
  "Radiator New Suzuki Pick Up RN101",
  "Radiator New/kabuli Stingray Up RN101",
  "Radiator New (Carry Daba) Suzuki Pick Up RN102",
  "Silencer Pipe Suzuki Pick Up SP605",
  "Silencer Repairing Labour",
  "Silencer Tail Pipe Suzuki Pick Up ST610",
  "Sun Shade / Wind Deflector Suzuki Pick Up SS808",
  "Engine Coolant Suzuki Pick Up CL802",
  "Shock Absorber Spring Suzuki Pick Up SS315",
  "Front Shock Absorber Kabuli Suzuki Pick Up FS310",
  "Shock Absorber Repairing Suzuki Pick Up SR910",
  "Shock Absorber Rear Suzuki Pick up SA-115",
  "Tappet Cover Cap Suzuki Pick Up TC110",
  "Tappet Cover Bolt Rubber Mounts Suzuki Pick Up RM405",
  "Tappet Cover Bolt Suzuki Pick Up TB205",
  "Tappet Cover Bolt Washer Suzuki Pick Up TW109",
  "Speedometer Gear Set Suzuki Pick Up SG800",
  "Starter Bush Suzuki Pick Up SB209",
  "Armature Repairing Suzuki Pick Up AR901",
  "Starter Carbon Brush Suzuki Pick Up SC410",
  "Clip / Pin Suzuki Pick Up L/H CP104",
  "Clutch Lever Genuine Suzuki Pick Up CR218",
  "Cutout Generator Suzuki Pick Up Original Kabli CO305",
  "Balance Rod Suzuki Pick Up Genuine BS7662",
  "Mat Set Suzuki Pick Up MT108",
  "Number Plate Holder/Bracket DR Suzuki Pick Up FP312",
  "Master Cylinder Suzuki Pick Up MC405",
  "Jack Rest / Battery Bracket Suzuki Pick Up JB619",
  "Nut Bolt & Washer Suzuki Pick Up NB214",
  "Mat Brackets set & Clips Suzuki Pick Up MT547",
  "Spark Plug NGK JPY Suzuki Pick Up SP450",
  "Spark Plug Genuine Suzuki Pick Up SZ220",
  "Point Distributor JPY Suzuki Pick Up PS850",
  "Belt Suzuki Pick Up BT400",
  "Oil Stick / Gauge Pickup Suzuki Pick Up OS600",
  "Plug Washer Suzuki Pick Up PW160",
  "Plug Wire JPY Suzuki Pick Up PW160",
  "Current Coil / Ignition Coil Suzuki Pick Up CC450",
  "Distributer Cup Suzuki Pick Up PT105",
  "Distributer Cup Carbon Suzuki Pick Up PY805",
  "Condenser Suzuki Pick Up CD650",
  "Petrol Cap Suzuki Pick Up PC900",
  "Oil Cap / Oil Cover Suzuki Pick Up OC350",
  "Oil Cap Jain / Oil Cover Jain Suzuki Pick Up OC210",
  "Distributor Bush Suzuki Pick Up DB150",
  "Gear Lever Kit Suzuki Pick Up GL410",
  "Gear Cable Shineray Accembly GC512",
  "Gear Cable Adjuster Shineray GC765",
  "Gear Cable Wire Shineray GH117",
  "Gear Cable Bush Shineray GT1869",
  "Gear Lever Shineray Repairing GG4178",
  "Gear Shaft adjuster Shineray GG4471",
  "Gear Lever Kit shineray GU210",
  "Gear Oil Suzuki Pick Up GO218",
  "Transmission Oil Suzuki Pick Up GT804",
  "Horn Suzuki Pick Up HN306",
  "Door Glass Handel Genuine Suzuki Pick Up SS714",
  "Head Gasket Kit Suzuki Pick Up HK920",
  "Half Compression Kit Suzuki Pick Up HC525",
  "Headlight Bulb Shineray HB118",
  "Hand Brake Cable Front Suzuki Pick Up HC601",
  "Hand Brake Cable Rear Suzuki Pick Up HC602",
  "Horn Button Suzuki Pick Up HB309",
  "Seal Shaft Suzuki Pick Up DS440",
  "Gear Lever Suzuki Pick Up GL415",
  "Complain Suzuki Pick Up CR901",
  "Complain seal Suzuki Pick Up CR901",
  "Complain Holder + Bolts & Nuts & washers Suzuki Pick Up CR901",
  "Main Seal Suzuki Pick Up FS318",
  "Oil Seal Suzuki Pick Up OS214",
  "Clutch Bearing (Main Shaft) Suzuki Pick Up CB608",
  "Headlight Suzuki Pick Up HL702",
  "Gear Lever Boot Suzuki Pick Up GB180",
  "Gear Lever Top / Cap Suzuki Pick Up GT419",
  "Deferential Seal JPY Suzuki Pick Up DH12776",
  "Deferential Oil Suzuki Pick Up D521",
  "STP Oil Kixx SK-7558",
  "Brake Drum Suzuki Pick Up Front L/R DR201",
  "Fuel Filter Suzuki Pick Up FF304",
  "Cabin Filter Suzuki Pick Up CF412",
  "Accelerator Cable Suzuki Pick Up AC508",
  "Fuel Tank Cap Complete Suzuki Pick Up FC615",
  "Accelerator Pedal Suzuki Pick Up SG-219",
  "Flasher Suzuki Pick Up FL107",
  "Ignition Switch Suzuki Pick Up IS722",
  "Steering switch assembly Suzuki Pickup SZ-99440",
  "Gear Seal Suzuki Pick Up Japan FS318",
  "Axle Seal Japan Suzuki Pick Up AS409",
  "Axle Bearing Koyo Suzuki Pick Up AB811",
  "Axle Cone JPY Suzuki Pick Up AN603",
  "Lathe Works Axle And Cone Fitting",
  "Door Glass LH AGC AUTOMOYIVE Suzuki Pick Up DG514",
  "Door Glass RH AGC AUTOMOYIVE Suzuki Pick Up DG514",
  "Side Mirror/Glass Set Suzuki Pick Up New Model DG514",
  "Flywheel Ring Gear Suzuki Genuine Pick Up FG740",
  "Dashboard Suzuki Genuine Pick Up DB830",
  "Fuel Tank Suzuki Genuine Pick Up FT912",
  "Water Jacket Upper Suzuki Pick Up EM114",
  "Water Jacket Lower Suzuki Pick Up EM115",
  "Door Lock assembly L/H Suzuki Pick Up DL620",
  "Engine Mounting Suzuki Pick Up EM480",
  "Fuel Pipe Suzuki Pick Up FP532",
  "Door Channel Suzuki Pick Up DC341",
  "Door Handle Suzuki Pick Up DH709",
  "Pump Grip Suzuki Pick Up SF265",
  "Suspension Bush Balance Rood Suzuki Pick Up SB819",
  "Fuel Filter Shineray JPY / FF284",
  "Fuel Pump Filter Suzuki Pick Up M-304",
  "Side Mirror/Glass Set Suzuki Pick Up Old Big DG514",
  "Jain kit suzuki Pickup Water Kit SM-320",
  "Full Jain kit Suzuki Pickup SM-9009",
  "Door Lock assembly R/H Suzuki Pick Up DL680",
  "Door Lock assembly Back Door Suzuki Pick Up JH-6678",
  "Gear Mounting Suzuki Pick Up EM760",
  "Accelerator Cable Shineray JP AC508",
  "steering switch assembly Suzuki Pickup ORG-2215",
  "Steering switch assembly Shineray JP-99860",
  "Fan Belt R-28/32 JPY 77823",
  "Disk Brake Paid Shineray STN-4117",
  "Drum Brake Shoe Shineray STN-6114",
  "Fuel Tank Suzuki Genuine Pick Up Euro2 E2912",
  "Fuel Pump Suzuki Pick Up Euro 2 FF304",
  "Fuel Pump Suzuki Pick Up Old BB305",
  "Axle Cone JPY Shineray A77893",
  "Cabin handle Suzuki Pickup RZ-155",
  "distributor Copper Bush Suzuki Pickup/Bolan JJ-4423",
  "distributor points Suzuki Pickup/Bolan JJ-8551",
  "distributor condenser Suzuki Pickup JPY-5571",
  "Silicone Mga Gray Original G-881",
  "Radiator Fan Accembly Suzuki Pickup YZ-4481K",
  "Camshaft Sensor Suzuki Pickup Genuine P10034",
  "Front Bumper Suzuki Pickup (MR2)",
  "Rear Bumper Suzuki Bolan (MR6)",
  "Bumper Spacer Set Suzuki Pickup 76002",
  "Bumper Indicator Light F/R Suzuki Pickup MJ657",
  "Bumper Indicator Light F/L Suzuki Pickup MJ658",
  "Bumper Light Cover Indicator F/R Suzuki Pickup",
  "Bumper Light Cover Indicator F/L Suzuki Pickup",
  "Brake Shoe Front wheel Suzuki Pickup S0126",
  "Brake Shoe Rear wheel Suzuki Pickup S0126",
  "Brake Cylinder Suzuki Pickup R/R MS213",
  "Brake Cylinder Suzuki Pickup R/L MS214",
  "Brake Cylinder Suzuki Pickup F/R MS215",
  "Brake Cylinder Suzuki Pickup F/L MS216",
  "Brake Cylinder Suzuki Pickup F/R Niple MS217",
  "Brake Cylinder Suzuki Pickup F/L Niple MS218",
  "Brake Washer Suzuki Pickup F/RL SC-4566",
  "Brake Washer Suzuki Pickup R/RL A7-03310",
  "Brake Oil A-Hydraulic Brake Fluid R A24255",
  "Silencer Rubber/Holder Suzuki Pickup Genuine A-1167330",
  "Throttle Cleaning Spray NASA K-5567",
  "WD-40 Cleaning Spray TN-3372",
  "Back Light R/L Suzuki Pickup S-667112",
  "Back Light R/R Suzuki Pickup S-667143",
  "Reverse Light Back Suzuki Pickup JP554/711",
  "Back Light Cover R/L Suzuki Pickup S-6672",
  "Back Light Cover R/R Suzuki Pickup S-6642",
  "Back Light Suzuki Bolan JP-57798",
  "Back Light Cover R/L Suzuki Bolan JP-57711",
  "Back Light Cover R/R Suzuki Bolan JP-57798",
  "Head light tube Suzuki Pickup JPY H4/100W",
  "Double point Bulb Suzuki P/B JP-1124",
  "Single Point Bulb Suzuki P/B JP-1024",
  "Bulb Holder Double Point Suzuki P/B JP-90978",
  "Bulb Holder Single Point suzuki P/B JP-80764",
  "Wiring Cable, Thimbles, FS, MS Mix (12254MR)",
  "Generator Cable Suzuki, Kabli, Thimble FS. C-2229",
  "Self Motor Wire/Cable, Fs Timble Orignal Kabli G-8873",
  "Wiring Cable, Thimbles Brass, Tape, Mix"
];

function toast(message) { $("toast").textContent = message; $("toast").classList.add("show"); setTimeout(() => $("toast").classList.remove("show"), 3000) }
function showLogin(error = "") { $("authView").classList.remove("hidden"); $("appView").classList.add("hidden"); $("loginError").textContent = error; }
function showApp() { $("authView").classList.add("hidden"); $("appView").classList.remove("hidden"); $("whoami").textContent = `${profile.name || currentUser.email} · ${profile.role}`; $("adminNav").classList.toggle("hidden", profile.role !== "admin"); }
function loadLocal() {
  try { state = JSON.parse(localStorage.getItem(STORE_KEY)) || { descriptions: [], receipts: [] } }
  catch { state = { descriptions: [], receipts: [] } }
  if (!Array.isArray(state.descriptions)) state.descriptions = [];
  if (!Array.isArray(state.receipts)) state.receipts = [];
  DEFAULT_DESCRIPTIONS.forEach(d => { if (!state.descriptions.some(x => x.toLowerCase() === d.toLowerCase())) state.descriptions.push(d); });
  saveLocal();
}
function saveLocal() { localStorage.setItem(STORE_KEY, JSON.stringify(state)) }
function addRow(x = {}) { rows.push({ description: x.description || "", quantity: x.quantity ?? "", price: x.price ?? "" }); drawRows() }
function drawRows() {
  $("rows").innerHTML = rows.map((x, i) => `<tr><td>${i + 1}</td><td><input class="field" list="descriptions" data-i="${i}" data-f="description" placeholder="Part description" value="${esc(x.description)}"></td><td><input class="field num" type="number" min=".01" step="any" data-i="${i}" data-f="quantity" value="${esc(x.quantity)}" placeholder="0"></td><td><input class="field num" type="number" min="0" step=".01" data-i="${i}" data-f="price" value="${esc(x.price)}" placeholder="0.00"></td><td class="lineTotal">${money(Number(x.quantity || 0) * Number(x.price || 0))}</td><td><button class="remove" data-r="${i}" aria-label="Remove item">×</button></td></tr>`).join("");
  $("count").textContent = rows.length + " items"; $("grand").textContent = money(rows.reduce((a, x) => a + Number(x.quantity || 0) * Number(x.price || 0), 0));
}
function refresh() {
  const sorted = [...new Set(state.descriptions)].sort((a, b) => a.localeCompare(b));
  $("descriptions").innerHTML = sorted.map(x => `<option value="${esc(x)}">`).join("");
  if ($("descriptionList")) $("descriptionList").innerHTML = sorted.length
    ? sorted.map((d, i) => `<div class="staff-row"><div><b>${esc(d)}</b><small>Available in invoice description dropdown</small></div><span class="muted">#${i + 1}</span></div>`).join("")
    : "No descriptions added yet.";
  renderHistory($("billSearch").value || "");
}
async function loadSharedDescriptions() {
  try {
    const snap = await db.collection("descriptions").get();
    snap.forEach(doc => {
      const value = (doc.data().text || "").trim();
      if (value && !state.descriptions.some(x => x.toLowerCase() === value.toLowerCase())) state.descriptions.push(value);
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
    await db.collection("descriptions").add({ text: value, createdAt: firebase.firestore.FieldValue.serverTimestamp(), createdBy: currentUser.uid });
    state.descriptions.push(value); saveLocal(); refresh(); $("addDescriptionForm").reset();
    $("descriptionMessage").textContent = "Description successfully added. Ab billing dropdown mein available hai.";
    toast("Description added successfully.");
  } catch (e) {
    $("descriptionMessage").textContent = "Save nahi ho saka: " + e.message;
  } finally { $("addDescriptionBtn").disabled = false; }
}
function renderHistory(query = "") {
  const q = query.trim().toLowerCase();

  const bills = state.receipts.filter(r =>
    !q ||
    r.receiptNo.toLowerCase().includes(q) ||
    (r.customerName || "").toLowerCase().includes(q) ||
    (r.carNumber || "").toLowerCase().includes(q) ||
    r.items.some(i => i.description.toLowerCase().includes(q))
  );

  $("history").innerHTML = bills.length
    ? bills.slice(0, 30).map(r => `
      <div class="historyItem" data-bill="${esc(r.receiptNo)}">
        <span>
          <b>${esc(r.receiptNo)}</b>
          <small>${new Date(r.createdAt).toLocaleString()}</small>
        </span>
        <span class="history-actions">
          <b>${money(r.grandTotal)}</b>
          <button
            type="button"
            class="history-delete"
            data-delete-bill="${esc(r.receiptNo)}"
            title="Delete this bill">
            Delete
          </button>
        </span>
      </div>
    `).join("")
    : "No matching bills.";
}

function deleteReceipt(receiptNo) {
  const index = state.receipts.findIndex(r => r.receiptNo === receiptNo);

  if (index === -1) return;

  if (!confirm(`Are you sure you want to delete ${receiptNo}?`)) return;

  state.receipts.splice(index, 1);

  const deletedNumber = Number(String(receiptNo).replace(/^BILL-/i, ""));
  const nextNumber = Number(localStorage.getItem("khanMotorsBillCounter") || 1);

  const numberStillExists = state.receipts.some(
    r => r.receiptNo === receiptNo
  );

  // All bills deleted: reset numbering to BILL-00001.
  if (state.receipts.length === 0) {
    localStorage.setItem("khanMotorsBillCounter", "1");
    toast("All bills deleted. Numbering reset to BILL-00001.");

  // Latest bill deleted: make its number available again.
  } else if (
    Number.isInteger(deletedNumber) &&
    deletedNumber > 0 &&
    deletedNumber === nextNumber - 1 &&
    !numberStillExists
  ) {
    localStorage.setItem(
      "khanMotorsBillCounter",
      String(deletedNumber)
    );

    toast(`${receiptNo} deleted. Number available for next bill.`);

  // Older or middle bill deleted: counter stays unchanged.
  } else {
    toast(`${receiptNo} deleted. Bill numbering unchanged.`);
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
  activeReceipt = r;
  $("receipt").className = "paper a4";
  $("size").value = "a4";

  // Left side: 6 logos
  const leftBrands = [
    ["BMW", "BMW.png"],
    ["Changan", "Changan.png"],
    ["Forland", "Forland.png"],
    ["Honda", "honda.png"],
    ["Hyundai", "Hyundai.png"],
    ["Kia", "kia.png"]
  ];

  // Right side: remaining 5 logos
  const rightBrands = [
    ["Lexus", "Lexus.png"],
    ["Mazda", "mazda.png"],
    ["Mercedes", "Mercedes.png"],
    ["Suzuki", "Suzuki.png"],
    ["Toyota", "Toyota.png"],
    ["BYD", "byd.png"]
  ];

  const brandHTML = brands => brands.map(([name, file]) =>
    `<img src="icons/${file}" alt="${name}" title="${name}">`
  ).join("");

  const subtotal = r.subtotal ?? r.items.reduce((a, x) => a + Number(x.total || 0), 0);

  $("receipt").innerHTML = `
    <section class="invoice-header-container">

      <div class="invoice-header-row">

        <!-- Contact Information -->
        <section class="contact-box">
          <h3>Contact Information</h3>

          <p>
            <b>Naeemullah Khan</b><br>
            <span class="contact-actions">
              <a href="tel:+923464660040">
                <img src="icons/phone-call.png" alt="">0346-4660040
              </a>
              <a href="https://wa.me/923464660040" target="_blank" rel="noopener">
                <img src="icons/whatsapp.png" alt="">WhatsApp
              </a>
            </span>
          </p>

          <p>
            <b>Bilal Khan</b><br>
            <span class="contact-actions">
              <a href="tel:+923441009809">
                <img src="icons/phone-call.png" alt="">0344-1009809
              </a>
              <a href="https://wa.me/923441009809" target="_blank" rel="noopener">
                <img src="icons/whatsapp.png" alt="">WhatsApp
              </a>
            </span>
          </p>

          <p class="email-line">
            <a href="mailto:bialkhan18.zkk@gmail.com">
              <img src="icons/email.png" alt="">bialkhan18.zkk@gmail.com
            </a>
          </p>
        </section>

        <!-- Left 6 Car Logos -->
        <div class="brand-side brand-left">
          ${brandHTML(leftBrands)}
        </div>

        <!-- Center Khan Motors -->
        <div class="main-logo-wrap">
          <img class="car-monogram"
               src="icons/khan-car-monogram.png"
               alt="Khan Motors">

          <h2>KHAN MOTORS</h2>
          <strong>AUTO REPAIRING WORKSHOP</strong>
        </div>

        <!-- Right 5 Car Logos -->
        <div class="brand-side brand-right">
          ${brandHTML(rightBrands)}
        </div>

        <!-- QR Scanner -->
        <section class="qr-box">
          <img src="location-qr.png" alt="Scan for Khan Motors location">
          <b>Scan for Location</b>
          <small>Khan Motors</small>
        </section>

      </div>
    </section>

    <!-- Invoice Heading -->
    <div class="invoice-heading-row">
      <div class="invoice-meta bill-meta">
        <b>Bill No.</b>
        <span>${esc(r.receiptNo)}</span>
      </div>

      <section class="invoice-title">
        <h1>INVOICE</h1>
      </section>

      <div class="invoice-meta date-meta">
        <b>Date</b>
        <span>${esc(formatBillDate(r.billDate))}</span>
      </div>
    </div>

    <!-- Customer Details -->
    <div class="customer-details">
      <div>
        <b>Customer / Car Name</b>
        <span>${esc(r.customerName || " ")}</span>
      </div>
      <div>
        <b>Car Number</b>
        <span>${esc(r.carNumber || " ")}</span>
      </div>
    </div>

    <!-- Invoice Items -->
    <table class="invoice-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Description</th>
          <th>Qty</th>
          <th>Price</th>
          <th>Total</th>
        </tr>
      </thead>

      <tbody>
        ${r.items.map((x, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${esc(x.description)}</td>
            <td>${x.quantity}</td>
            <td>${money(x.price)}</td>
            <td>${money(x.total)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>

    <!-- Bottom Section: Amounts + Signatures + Footer -->
    <section class="invoice-bottom-block">

      <div class="amount-summary">

        <div>
          <span>Subtotal</span>
          <b>${money(subtotal)}</b>
        </div>

        <div>
          <span>Advance</span>
          <b>${r.advance ? "− " + money(r.advance) : "—"}</b>
        </div>

        <div class="balance">
          <strong>GRAND TOTAL / BALANCE</strong>
          <b>${money(r.grandTotal)}</b>
        </div>

      </div>

      <!-- Both signatures on same level -->
     
<div class="signature-area">

  <div class="signature-box">
    <div class="signature-content">
      <b>Received / Authorized By:</b>
      <span>${esc(r.signatureName || "")}</span>
    </div>
    <div class="signature-line"></div>
  </div>

  <div class="signature-box">
    <div class="signature-content">
      <b>Signature:</b>
      <span></span>
    </div>
    <div class="signature-line"></div>
  </div>

</div>

      <!-- Footer -->
      <div class="invoice-footer">
        Thank you for your business!<br>
        <b>KHAN MOTORS · AUTO REPAIR SERVICE</b>
      </div>

    </section>
  `;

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
  $("rows").addEventListener("input", e => { const f = e.target.dataset.f; if (!f) return; const i = Number(e.target.dataset.i); rows[i][f] = e.target.value; const tr = e.target.closest("tr"); tr.querySelector(".lineTotal").textContent = money(Number(rows[i].quantity || 0) * Number(rows[i].price || 0)); $("grand").textContent = money(rows.reduce((a, x) => a + Number(x.quantity || 0) * Number(x.price || 0), 0)) });
  $("rows").addEventListener("click", e => { if (e.target.dataset.r !== undefined) { rows.splice(Number(e.target.dataset.r), 1); drawRows() } });
  $("add").onclick = () => addRow(); $("new").onclick = () => { rows = []; $("customerName").value = ""; $("carNumber").value = ""; $("advanceAmount").value = ""; $("signatureName").value = ""; $("billDate").value = localDateValue(); addRow(); addRow() }; $("clear").onclick = () => { rows = []; addRow(); drawRows() };
  $("save").onclick = () => { try { const r = createReceipt(); refresh(); preview(r); toast("Invoice saved on this browser.") } catch (e) { toast(e.message) } };
  $("history").addEventListener("click", e => {
  const deleteButton = e.target.closest("[data-delete-bill]");

  if (deleteButton) {
    e.stopPropagation();
    deleteReceipt(deleteButton.dataset.deleteBill);
    return;
  }

  const el = e.target.closest("[data-bill]");

  if (el) {
    const r = state.receipts.find(
      x => x.receiptNo === el.dataset.bill
    );

    if (r) preview(r);
  }
});
  $("billSearch").addEventListener("input", e => renderHistory(e.target.value));
  $("close").onclick = () => $("modal").classList.add("hidden"); $("modal").onclick = e => { if (e.target.id === "modal") $("modal").classList.add("hidden") };
  $("size").onchange = e => $("receipt").className = "paper " + (e.target.value === "80" ? "w80" : e.target.value === "58" ? "w58" : "a4");
  $("print").onclick = doPrint; $("pdf").onclick = doPrint; window.onafterprint = () => document.body.classList.remove("p80", "p58");
  $("adminNav").addEventListener("click", e => { if (e.target.dataset.tab) setTab(e.target.dataset.tab) });
  $("createUserForm").addEventListener("submit", createStaff);
  $("addDescriptionForm").addEventListener("submit", addDescription);
  $("userList").addEventListener("click", e => { const b = e.target.closest("[data-toggle-user]"); if (b) toggleUser(b.dataset.toggleUser, b.dataset.active === "true") });
}
document.addEventListener("DOMContentLoaded", init);