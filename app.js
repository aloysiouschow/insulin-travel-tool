// app.js
// Interactive Travel Insulin Adjustment logic and DOM controller.

// 1. Comprehensive list of major international cities and their typical timezone offsets (in hours)
const citiesDatabase = [
  { name: "Singapore", country: "Singapore", offset: 8 },
  { name: "London", country: "United Kingdom", offset: 1 },
  { name: "Sydney", country: "Australia", offset: 10 },
  { name: "Melbourne", country: "Australia", offset: 10 },
  { name: "Perth", country: "Australia", offset: 8 },
  { name: "Tokyo", country: "Japan", offset: 9 },
  { name: "Seoul", country: "South Korea", offset: 9 },
  { name: "New Delhi", country: "India", offset: 5.5 },
  { name: "Mumbai", country: "India", offset: 5.5 },
  { name: "Dubai", country: "United Arab Emirates", offset: 4 },
  { name: "Riyadh", country: "Saudi Arabia", offset: 3 },
  { name: "Johannesburg", country: "South Africa", offset: 2 },
  { name: "Cape Town", country: "South Africa", offset: 2 },
  { name: "Berlin", country: "Germany", offset: 2 },
  { name: "Paris", country: "France", offset: 2 },
  { name: "Rome", country: "Italy", offset: 2 },
  { name: "Bangkok", country: "Thailand", offset: 7 },
  { name: "Hanoi", country: "Vietnam", offset: 7 },
  { name: "Ho Chi Minh City", country: "Vietnam", offset: 7 },
  { name: "Jakarta", country: "Indonesia", offset: 7 },
  { name: "Manila", country: "Philippines", offset: 8 },
  { name: "Auckland", country: "New Zealand", offset: 12 },
  { name: "Wellington", country: "New Zealand", offset: 12 },
  { name: "New York", country: "United States", offset: -5 },
  { name: "Los Angeles", country: "United States", offset: -8 },
  { name: "Chicago", country: "United States", offset: -6 },
  { name: "Denver", country: "United States", offset: -7 },
  { name: "San Francisco", country: "United States", offset: -8 },
  { name: "Seattle", country: "United States", offset: -8 },
  { name: "Boston", country: "United States", offset: -5 },
  { name: "Miami", country: "United States", offset: -5 },
  { name: "Toronto", country: "Canada", offset: -5 },
  { name: "Vancouver", country: "Canada", offset: -8 },
  { name: "Montreal", country: "Canada", offset: -5 },
  { name: "Brasilia", country: "Brazil", offset: -3 },
  { name: "Rio de Janeiro", country: "Brazil", offset: -3 },
  { name: "Buenos Aires", country: "Argentina", offset: -3 },
  { name: "Hong Kong", country: "Hong Kong", offset: 8 },
  { name: "Taipei", country: "Taiwan", offset: 8 },
  { name: "Beijing", country: "China", offset: 8 },
  { name: "Shanghai", country: "China", offset: 8 },
  { name: "Cairo", country: "Egypt", offset: 3 },
  { name: "Nairobi", country: "Kenya", offset: 3 },
  { name: "Moscow", country: "Russia", offset: 3 },
  { name: "Istanbul", country: "Turkey", offset: 3 },
  { name: "Athens", country: "Greece", offset: 3 },
  { name: "Madrid", country: "Spain", offset: 2 },
  { name: "Zurich", country: "Switzerland", offset: 2 },
  { name: "Amsterdam", country: "Netherlands", offset: 2 },
  { name: "Honolulu", country: "United States", offset: -10 },
  { name: "Anchorage", country: "United States", offset: -9 }
];

// Helper to format offsets nicely, e.g. "+08:00" or "-05:00"
function formatOffsetString(offset) {
  const sign = offset >= 0 ? "+" : "-";
  const absOffset = Math.abs(offset);
  const hours = Math.floor(absOffset);
  const minutes = Math.round((absOffset - hours) * 60);
  const hoursStr = String(hours).padStart(2, '0');
  const minsStr = String(minutes).padStart(2, '0');
  return `UTC ${sign}${hoursStr}:${minsStr}`;
}

// Helper to generate canonical string name for search datalist option
function getCityCanonicalName(city) {
  return `${city.name}, ${city.country} (${formatOffsetString(city.offset)})`;
}

// Helper to find a city matching the input string
function findCityByInput(inputValue) {
  if (!inputValue) return null;
  const trimmed = inputValue.trim().toLowerCase();
  
  // 1. Exact match against canonical name
  let found = citiesDatabase.find(c => getCityCanonicalName(c).toLowerCase() === trimmed);
  if (found) return found;

  // 2. Match against "City, Country"
  found = citiesDatabase.find(c => `${c.name}, ${c.country}`.toLowerCase() === trimmed);
  if (found) return found;

  // 3. Match against just "City"
  found = citiesDatabase.find(c => c.name.toLowerCase() === trimmed);
  if (found) return found;

  return null;
}

// 2. DOM Elements
const originCityInput = document.getElementById("origin-city");
const destCityInput = document.getElementById("dest-city");
const originCitiesDatalist = document.getElementById("origin-cities-list");
const destCitiesDatalist = document.getElementById("dest-cities-list");

const originCustomOffsetContainer = document.getElementById("origin-custom-offset-container");
const destCustomOffsetContainer = document.getElementById("dest-custom-offset-container");

const originOffsetSelect = document.getElementById("origin-offset");
const destOffsetSelect = document.getElementById("dest-offset");

const originTimePreview = document.getElementById("origin-time-preview");
const destTimePreview = document.getElementById("dest-time-preview");

const departureInput = document.getElementById("departure-time");
const arrivalInput = document.getElementById("arrival-time");
const usualDoseInput = document.getElementById("usual-dose");
const usualTimeInput = document.getElementById("usual-time");

// Summary elements
const summaryDuration = document.getElementById("summary-duration");
const summaryShift = document.getElementById("summary-shift");
const summaryDirection = document.getElementById("summary-direction");
const summaryAdjustment = document.getElementById("summary-adjustment");

// Results and timeline
const tabOptionA = document.getElementById("tab-option-a");
const tabOptionB = document.getElementById("tab-option-b");
const strategyExplanation = document.getElementById("strategy-explanation");
const timelineContainer = document.getElementById("timeline-container");
const gradualShiftContainer = document.getElementById("gradual-shift-container");
const printItinerarySummary = document.getElementById("print-itinerary-summary");

let currentStrategy = "A"; // Default to Strategy A: 24h Interval

// 3. Populate selectors & datalists
function initializeSelectors() {
  // Populate datalists
  citiesDatabase.forEach(city => {
    const canonical = getCityCanonicalName(city);
    
    const optionOrig = document.createElement("option");
    optionOrig.value = canonical;
    originCitiesDatalist.appendChild(optionOrig);

    const optionDest = document.createElement("option");
    optionDest.value = canonical;
    destCitiesDatalist.appendChild(optionDest);
  });

  // Populate numeric custom offset selectors (-12 to +14 in 0.5 increments)
  for (let offset = -12; offset <= 14; offset += 0.5) {
    const optOrig = document.createElement("option");
    optOrig.value = offset;
    optOrig.textContent = formatOffsetString(offset);
    originOffsetSelect.appendChild(optOrig);

    const optDest = document.createElement("option");
    optDest.value = offset;
    optDest.textContent = formatOffsetString(offset);
    destOffsetSelect.appendChild(optDest);
  }

  // Set default values (Singapore to London)
  const defaultOrigin = citiesDatabase.find(c => c.name === "Singapore");
  const defaultDest = citiesDatabase.find(c => c.name === "London");

  originCityInput.value = getCityCanonicalName(defaultOrigin);
  originOffsetSelect.value = defaultOrigin.offset;

  destCityInput.value = getCityCanonicalName(defaultDest);
  destOffsetSelect.value = defaultDest.offset;

  // Set default flight dates: Today at 10:00 SGT, arriving Today at 16:00 BST
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  
  departureInput.value = `${dateStr}T10:00`;
  arrivalInput.value = `${dateStr}T16:00`;
}

// 4. Update Timezone Previews based on City inputs
function updateTimezones() {
  const originCity = findCityByInput(originCityInput.value);
  const destCity = findCityByInput(destCityInput.value);

  // Handle origin city match
  if (originCity) {
    originCustomOffsetContainer.style.display = "none";
    originOffsetSelect.value = originCity.offset;
    originTimePreview.textContent = `Offset: ${formatOffsetString(originCity.offset)}`;
  } else {
    // Unlisted custom city: show custom offset selector
    originCustomOffsetContainer.style.display = "block";
    const manualOffset = parseFloat(originOffsetSelect.value);
    originTimePreview.textContent = `Offset: ${formatOffsetString(manualOffset)} (Custom)`;
  }

  // Handle destination city match
  if (destCity) {
    destCustomOffsetContainer.style.display = "none";
    destOffsetSelect.value = destCity.offset;
    destTimePreview.textContent = `Offset: ${formatOffsetString(destCity.offset)}`;
  } else {
    // Unlisted custom city: show custom offset selector
    destCustomOffsetContainer.style.display = "block";
    const manualOffset = parseFloat(destOffsetSelect.value);
    destTimePreview.textContent = `Offset: ${formatOffsetString(manualOffset)} (Custom)`;
  }
}

// Event listeners for city search autocomplete formatting (on blur)
originCityInput.addEventListener("blur", () => {
  const city = findCityByInput(originCityInput.value);
  if (city) {
    originCityInput.value = getCityCanonicalName(city);
  }
  updateTimezones();
  recalculate();
});

destCityInput.addEventListener("blur", () => {
  const city = findCityByInput(destCityInput.value);
  if (city) {
    destCityInput.value = getCityCanonicalName(city);
  }
  updateTimezones();
  recalculate();
});

// React instantly to input changes on city search
originCityInput.addEventListener("input", () => {
  updateTimezones();
  recalculate();
});

destCityInput.addEventListener("input", () => {
  updateTimezones();
  recalculate();
});

// User manually tweaking custom offset dropdowns
originOffsetSelect.addEventListener("change", () => {
  updateTimezones();
  recalculate();
});

destOffsetSelect.addEventListener("change", () => {
  updateTimezones();
  recalculate();
});

// Event listeners for recalculation inputs
[departureInput, arrivalInput, usualDoseInput, usualTimeInput].forEach(elem => {
  elem.addEventListener("input", recalculate);
});

// Tab controls
tabOptionA.addEventListener("click", () => {
  currentStrategy = "A";
  tabOptionA.classList.add("active");
  tabOptionB.classList.remove("active");
  recalculate();
});

tabOptionB.addEventListener("click", () => {
  currentStrategy = "B";
  tabOptionB.classList.add("active");
  tabOptionA.classList.remove("active");
  recalculate();
});

// 5. Recalculation logic
function recalculate() {
  const originOffset = parseFloat(originOffsetSelect.value);
  const destOffset = parseFloat(destOffsetSelect.value);
  const departureLocal = departureInput.value;
  const arrivalLocal = arrivalInput.value;
  const usualDose = parseFloat(usualDoseInput.value);
  const usualTime = usualTimeInput.value;

  if (!departureLocal || !arrivalLocal || isNaN(usualDose) || !usualTime) {
    return;
  }

  // Parse departure and arrival UTC timestamps
  const depUTC = new Date(departureLocal + ":00Z").getTime() - originOffset * 60 * 60 * 1000;
  const arrUTC = new Date(arrivalLocal + ":00Z").getTime() - destOffset * 60 * 60 * 1000;

  const flightDurationHours = (arrUTC - depUTC) / (1000 * 60 * 60);
  const tzDifference = destOffset - originOffset;
  const requiresAdjustment = Math.abs(tzDifference) >= 5;

  // Render flight summary
  if (flightDurationHours < 0) {
    summaryDuration.innerHTML = `<span style="color: var(--color-danger)">Invalid Date</span>`;
    summaryDuration.title = "Arrival time must be chronologically after departure time.";
    return;
  }

  summaryDuration.textContent = `${flightDurationHours.toFixed(1)}h`;
  summaryShift.textContent = `${tzDifference >= 0 ? "+" : ""}${tzDifference}h`;
  
  let directionText = "North-South";
  let directionClass = "";
  if (tzDifference < 0) {
    directionText = "Westward";
    directionClass = "westward";
  } else if (tzDifference > 0) {
    directionText = "Eastward";
    directionClass = "eastward";
  }
  summaryDirection.textContent = directionText;
  summaryDirection.className = `value ${directionClass}`;

  summaryAdjustment.textContent = requiresAdjustment ? "Required" : "Not Needed";
  summaryAdjustment.className = `value ${requiresAdjustment ? "warning-color" : ""}`;

  // Print itinerary summary updates
  const originCityMatch = findCityByInput(originCityInput.value);
  const destCityMatch = findCityByInput(destCityInput.value);
  const originDisplayName = originCityMatch ? originCityMatch.name : (originCityInput.value || "Departure City");
  const destDisplayName = destCityMatch ? destCityMatch.name : (destCityInput.value || "Arrival City");

  printItinerarySummary.innerHTML = `
    <strong>Itinerary:</strong> ${originDisplayName} (${formatOffsetString(originOffset)}) to ${destDisplayName} (${formatOffsetString(destOffset)}) | 
    <strong>Flight:</strong> ${departureLocal.replace('T', ' ')} (Home Local) &rarr; ${arrivalLocal.replace('T', ' ')} (Local Destination) | 
    <strong>Dose:</strong> ${usualDose} Units of Basal Insulin (Usually at ${usualTime})
  `;

  // Helper date formatting
  function formatLocal(utcTimestamp, offset) {
    const d = new Date(utcTimestamp + offset * 60 * 60 * 1000);
    const iso = d.toISOString();
    return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
  }

  function getStatus(utcTime) {
    // Tolerances to prevent quick edge switches
    if (utcTime < depUTC - 10 * 60 * 1000) return "At Home";
    if (utcTime >= depUTC - 10 * 60 * 1000 && utcTime <= arrUTC + 10 * 60 * 1000) return "In Flight";
    return "At Destination";
  }

  // Calculate day of flight dose (D0 dose)
  const d0DateStr = departureLocal.slice(0, 10);
  const d0DoseLocal = `${d0DateStr}T${usualTime}`;
  const d0DoseUTC = new Date(d0DoseLocal + ":00Z").getTime() - originOffset * 60 * 60 * 1000;

  let schedule = [];

  // Update strategy description text based on inputs
  let strategyHtml = "";

  if (!requiresAdjustment) {
    strategyHtml = `
      <strong>No timezone adjustments needed:</strong> Since you are travelling across fewer than 5 time zones (${Math.abs(tzDifference)} zone shift), you do not need to adjust your basal insulin doses. You can keep your full daily dose (${usualDose} units) and align to local time at the destination immediately.
    `;
    
    // Normal schedule
    schedule = [
      {
        title: "Dose 0 (Departure Day)",
        utc: d0DoseUTC,
        percent: 100,
        dose: usualDose,
        note: "Take your normal dose of insulin at your usual home time."
      },
      {
        title: "Dose 1 (Day 1 at Destination)",
        utc: d0DoseUTC + 24 * 60 * 60 * 1000,
        percent: 100,
        dose: usualDose,
        note: "Take your normal dose, aligned to the local destination time."
      },
      {
        title: "Dose 2 (Day 2 at Destination)",
        utc: d0DoseUTC + 48 * 60 * 60 * 1000,
        percent: 100,
        dose: usualDose,
        note: "Continue taking your full dose at your usual injection time in local destination time."
      }
    ];

    gradualShiftContainer.style.display = "none";
  } else {
    // Adjustment is REQUIRED (>= 5 zones)
    if (currentStrategy === "A") {
      // Regimen A: 24h intervals + Gradual Shifting
      const shiftWord = tzDifference < 0 ? "later" : "earlier";
      const intervalHour = tzDifference < 0 ? "25 hours" : "23 hours";
      
      strategyHtml = `
        <strong>Option A (24h Interval Spacing):</strong> Keep your basal insulin injection spacing at 24 hours during transit. Once you arrive, you will take it at a different local time, and then gradually shift your schedule by <strong>1 hour ${shiftWord}</strong> every day (${intervalHour} spacing) until you align back to your preferred injection time of ${usualTime} local time.
      `;

      const dose0_utc = d0DoseUTC;
      const dose1_utc = dose0_utc + 24 * 60 * 60 * 1000;
      
      let dose2_utc;
      let shiftText = "";
      if (tzDifference < 0) {
        dose2_utc = dose1_utc + 25 * 60 * 60 * 1000; // Westward: 25h
        shiftText = "Shift 1 hour later (25-hour interval from previous dose).";
      } else {
        dose2_utc = dose1_utc + 23 * 60 * 60 * 1000; // Eastward: 23h
        shiftText = "Shift 1 hour earlier (23-hour interval from previous dose).";
      }

      schedule = [
        {
          title: "Dose 0 (Departure Day)",
          utc: dose0_utc,
          percent: 100,
          dose: usualDose,
          note: `Take your full usual dose at your usual home time (${usualTime}). Use your home-time watch to keep track.`
        },
        {
          title: "Dose 1 (Day 1 - 24h Interval)",
          utc: dose1_utc,
          percent: 100,
          dose: usualDose,
          note: `Take your full usual dose exactly 24 hours after Dose 0. Keep using your home-time watch.`
        },
        {
          title: "Dose 2 (Day 2 - Gradual Shift Start)",
          utc: dose2_utc,
          percent: 100,
          dose: usualDose,
          note: `${shiftText} Continue this daily adjustment plan.`
        }
      ];

      // Build subsequent shifting table
      buildGradualShiftTable(dose1_utc, tzDifference, usualDose, usualTime, destOffset, originOffset);
    } else {
      // Regimen B: 1/2 TDD Reset
      
      if (tzDifference < 0) {
        // Westward
        const dose0_utc = d0DoseUTC;
        // First occurrence of usual injection time in destination local time
        const dose1_utc = dose0_utc - tzDifference * 60 * 60 * 1000; 
        const dose2_utc = dose1_utc + 24 * 60 * 60 * 1000;

        strategyHtml = `
          <strong>Option B (1/2 TDD Reset - Westward):</strong> Align immediately to your destination's local time upon arrival. Because the day is lengthened, the gap to your first local injection is too long. To bridge it safely, take a <strong>reduced dose of 50% (½ TDD)</strong> at your preferred local time at the destination, then resume your full dose at the local time the next day.
        `;

        schedule = [
          {
            title: "Dose 0 (Departure Day)",
            utc: dose0_utc,
            percent: 100,
            dose: usualDose,
            note: `Take your full usual dose at your usual home time (${usualTime}).`
          },
          {
            title: "Dose 1 (Transition Dose - 1/2 TDD)",
            utc: dose1_utc,
            percent: 50,
            dose: usualDose * 0.5,
            note: `Take exactly <strong>half of your normal dose</strong> (${usualDose * 0.5} units) at your usual local time (${usualTime}) at the destination. This bridges the longer day safely.`
          },
          {
            title: "Dose 2 (Regular Schedule Resumed)",
            utc: dose2_utc,
            percent: 100,
            dose: usualDose,
            note: "Resume your full daily dose at your usual injection time in local destination time."
          }
        ];
      } else {
        // Eastward
        const dose0_utc = d0DoseUTC;
        // First occurrence of usual injection time in destination local time (24 - tzDifference hours after Dose 0)
        const dose1_utc = dose0_utc + (24 - tzDifference) * 60 * 60 * 1000;
        const dose2_utc = dose1_utc + 24 * 60 * 60 * 1000;

        strategyHtml = `
          <strong>Option B (1/2 TDD Reset - Eastward):</strong> Align immediately to your destination's local time. Because the day is shortened, the interval between Dose 0 and your first local destination injection time is shortened. To prevent insulin stacking (hypoglycemia), take a <strong>reduced dose of 50% (½ TDD)</strong> for the first local dose, then resume full doses.
        `;

        schedule = [
          {
            title: "Dose 0 (Departure Day)",
            utc: dose0_utc,
            percent: 100,
            dose: usualDose,
            note: `Take your full usual dose at your usual home time (${usualTime}).`
          },
          {
            title: "Dose 1 (Transition Dose - 1/2 TDD)",
            utc: dose1_utc,
            percent: 50,
            dose: usualDose * 0.5,
            note: `Take exactly <strong>half of your normal dose</strong> (${usualDose * 0.5} units) at your usual local time (${usualTime}) in the destination country. This prevents overlap after the shortened interval.`
          },
          {
            title: "Dose 2 (Regular Schedule Resumed)",
            utc: dose2_utc,
            percent: 100,
            dose: usualDose,
            note: "Resume your full daily dose at your usual injection time in local destination time."
          }
        ];
      }

      gradualShiftContainer.style.display = "none";
    }
  }

  strategyExplanation.innerHTML = strategyHtml;

  // --- Render Visualizer ---
  const visualizerContainer = document.getElementById("visualizer-container");
  if (visualizerContainer) {
    const visStart = depUTC - 12 * 60 * 60 * 1000;
    const visEnd = arrUTC + 24 * 60 * 60 * 1000;
    const visSpan = visEnd - visStart;

    const pDep = ((depUTC - visStart) / visSpan) * 100;
    const pArr = ((arrUTC - visStart) / visSpan) * 100;

    const originCityMatch = findCityByInput(originCityInput.value);
    const destCityMatch = findCityByInput(destCityInput.value);
    const originDisplayName = originCityMatch ? originCityMatch.name : (originCityInput.value || "Departure");
    const destDisplayName = destCityMatch ? destCityMatch.name : (destCityInput.value || "Arrival");

    const origCode = originDisplayName.slice(0, 3).toUpperCase();
    const destCode = destDisplayName.slice(0, 3).toUpperCase();

    let visHtml = `
      <!-- Base timeline track -->
      <div style="position: absolute; top: 30px; left: 0; right: 0; height: 4px; background: rgba(255,255,255,0.08); border-radius: 2px; z-index: 1;"></div>
      
      <!-- Flight path highlights -->
      <div style="position: absolute; top: 30px; left: ${pDep}%; width: ${pArr - pDep}%; height: 6px; background: linear-gradient(90deg, var(--color-accent-highlight), var(--color-accent-primary)); transform: translateY(-1px); border-radius: 3px; z-index: 2; box-shadow: 0 0 12px rgba(6,182,212,0.35);"></div>
      
      <!-- Departure Pin -->
      <div style="position: absolute; top: 30px; left: ${pDep}%; transform: translate(-50%, -50%); z-index: 3; text-align: center; pointer-events: none;">
        <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--color-accent-highlight); border: 2px solid var(--bg-main); box-shadow: 0 0 8px var(--color-accent-highlight);"></div>
        <div style="font-size: 0.65rem; font-weight: 700; color: var(--text-primary); margin-top: 1.2rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">${origCode}</div>
      </div>

      <!-- Arrival Pin -->
      <div style="position: absolute; top: 30px; left: ${pArr}%; transform: translate(-50%, -50%); z-index: 3; text-align: center; pointer-events: none;">
        <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--color-accent-primary); border: 2px solid var(--bg-main); box-shadow: 0 0 8px var(--color-accent-primary);"></div>
        <div style="font-size: 0.65rem; font-weight: 700; color: var(--text-primary); margin-top: 1.2rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">${destCode}</div>
      </div>
    `;

    // Render Dose pins
    schedule.forEach(item => {
      if (item.utc >= visStart && item.utc <= visEnd) {
        const pDose = ((item.utc - visStart) / visSpan) * 100;
        
        let doseColor = "var(--color-accent-highlight)";
        if (item.percent === 50) doseColor = "var(--color-warning)";
        
        const doseStatus = getStatus(item.utc);
        const activeOffset = doseStatus === "At Home" ? originOffset : destOffset;
        const doseLocalTime = item.utc + activeOffset * 60 * 60 * 1000;
        const doseTimeStr = new Date(doseLocalTime).toISOString().slice(11, 16);

        let badgeText = "D2";
        if (item.title.includes("0")) badgeText = "D0";
        else if (item.title.toLowerCase().includes("transition")) badgeText = "Trans";
        else if (item.title.includes("1")) badgeText = "D1";

        const tooltip = `${item.title}: ${item.dose} U (${item.percent}%) at ${doseTimeStr} (${doseStatus})`;

        visHtml += `
          <div style="position: absolute; top: 30px; left: ${pDose}%; transform: translate(-50%, -50%); z-index: 4; text-align: center; cursor: pointer;" title="${tooltip}">
            <div style="font-size: 0.6rem; font-weight: 700; color: ${doseColor}; margin-bottom: 1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">${badgeText}</div>
            <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--bg-main); border: 2px solid ${doseColor}; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 6px ${doseColor}; transition: transform 0.15s ease;" onmouseover="this.style.transform='scale(1.25)'; this.style.borderColor='var(--text-primary)';" onmouseout="this.style.transform='scale(1)'; this.style.borderColor='${doseColor}';">
              <div style="width: 4px; height: 4px; border-radius: 50%; background: ${doseColor};"></div>
            </div>
            <div style="font-size: 0.55rem; color: var(--text-secondary); margin-top: 1.1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">${doseTimeStr}</div>
          </div>
        `;
      }
    });

    visualizerContainer.innerHTML = visHtml;
  }

  // Render Timeline DOM elements
  timelineContainer.innerHTML = "";
  schedule.forEach(item => {
    const card = document.createElement("div");
    card.className = "timeline-card";

    // Set badge content
    let badgeLabel = `D${item.title.match(/\d+/)[0]}`;
    if (item.title.includes("transition")) badgeLabel = "Trans";

    const badgeColor = item.percent === 50 ? "reduced" : "";

    // Status Badge determination
    const status = getStatus(item.utc);
    let statusClass = "badge-home";
    let statusLabel = "At Home";
    if (status === "In Flight") {
      statusClass = "badge-flight";
      statusLabel = "✈️ In Flight";
    } else if (status === "At Destination") {
      statusClass = "badge-destination";
      statusLabel = "📍 At Destination";
    }

    // Syringe visual preview representation
    const syringeLevelPercent = item.percent;
    const syringeLevelColor = item.percent === 50 ? "var(--color-warning)" : "var(--color-accent-highlight)";
    
    card.innerHTML = `
      <div class="timeline-badge">${badgeLabel}</div>
      <div class="timeline-content">
        <div class="timeline-header">
          <h4 class="dose-title">${item.title}</h4>
          <span class="dose-amount ${badgeColor}">${item.dose} Units (${item.percent}%)</span>
        </div>
        <div>
          <span class="dose-location-badge ${statusClass}">${statusLabel}</span>
        </div>
        
        <!-- Syringe liquid levels meter -->
        <div style="background: rgba(255, 255, 255, 0.05); height: 8px; border-radius: 4px; border: 1px solid var(--border-light); margin-bottom: 1rem; overflow: hidden; position: relative;">
          <div style="width: ${syringeLevelPercent}%; background: ${syringeLevelColor}; height: 100%; transition: width 0.5s ease-out; box-shadow: 0 0 8px ${syringeLevelColor};"></div>
        </div>

        <div class="timeline-time-comparison">
          <div class="time-box ${status === 'At Home' ? 'active-time' : ''}">
            <span class="title">Home Time</span>
            <span class="val">${formatLocal(item.utc, originOffset)}</span>
          </div>
          <div class="time-box ${status === 'At Destination' ? 'active-time' : ''}">
            <span class="title">Destination Time</span>
            <span class="val">${formatLocal(item.utc, destOffset)}</span>
          </div>
        </div>
        <p class="dose-instructions">${item.note}</p>
      </div>
    `;
    timelineContainer.appendChild(card);
  });
}

// 6. Build the gradual shift table generator for Option A
function buildGradualShiftTable(dose1_utc, tzDifference, usualDose, usualTime, destOffset, originOffset) {
  gradualShiftContainer.innerHTML = "";
  gradualShiftContainer.style.display = "block";

  const containerTitle = document.createElement("h3");
  containerTitle.textContent = "📅 Gradual Time Zone Alignment Schedule";
  containerTitle.style.marginBottom = "1rem";
  containerTitle.style.fontSize = "1.2rem";
  containerTitle.style.color = "var(--color-accent-highlight)";
  gradualShiftContainer.appendChild(containerTitle);

  const tableContainer = document.createElement("div");
  tableContainer.className = "shift-table-container";

  const descParagraph = document.createElement("p");
  descParagraph.style.fontSize = "0.85rem";
  descParagraph.style.color = "var(--text-secondary)";
  descParagraph.style.marginBottom = "1rem";
  
  const targetOffsetDirection = tzDifference < 0 ? "later (+1h)" : "earlier (-1h)";
  descParagraph.innerHTML = `To align back to your preferred local injection time of <strong>${usualTime}</strong>, shift your dose ${targetOffsetDirection} each day as shown below. <strong>Always test blood sugar frequently during shifts.</strong>`;
  tableContainer.appendChild(descParagraph);

  const table = document.createElement("table");
  table.className = "shift-table";

  table.innerHTML = `
    <thead>
      <tr>
        <th>Day</th>
        <th>Interval</th>
        <th>Home Time</th>
        <th>Destination Local Time</th>
        <th>Dose</th>
      </tr>
    </thead>
    <tbody id="shift-table-body">
    </tbody>
  `;
  tableContainer.appendChild(table);
  gradualShiftContainer.appendChild(tableContainer);

  const tbody = table.querySelector("#shift-table-body");

  // Helper date formatting
  function formatLocal(utcTimestamp, offset) {
    const d = new Date(utcTimestamp + offset * 60 * 60 * 1000);
    const iso = d.toISOString();
    return `${iso.slice(5, 10)} ${iso.slice(11, 16)}`; // MM-DD HH:mm
  }

  let currentDoseUTC = dose1_utc;
  const targetHour = parseInt(usualTime.split(":")[0]);
  const targetMinute = parseInt(usualTime.split(":")[1]);

  let dayIndex = 2;
  const maxDays = 20; // Safety cap

  while (dayIndex <= maxDays) {
    let nextDoseUTC;
    let intervalText = "";

    if (tzDifference < 0) {
      // Westward: shift 1h later (25h)
      nextDoseUTC = currentDoseUTC + 25 * 60 * 60 * 1000;
      intervalText = "+1h Later (25h)";
    } else {
      // Eastward: shift 1h earlier (23h)
      nextDoseUTC = currentDoseUTC + 23 * 60 * 60 * 1000;
      intervalText = "-1h Earlier (23h)";
    }

    const destLocalTime = new Date(nextDoseUTC + destOffset * 60 * 60 * 1000);
    const localHour = destLocalTime.getUTCHours();
    const localMinute = destLocalTime.getUTCMinutes();

    const homeTimeFormatted = formatLocal(nextDoseUTC, originOffset);
    const destTimeFormatted = formatLocal(nextDoseUTC, destOffset);

    // Append table row
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>Day ${dayIndex}</td>
      <td style="color: var(--color-accent-highlight);">${intervalText}</td>
      <td>${homeTimeFormatted}</td>
      <td style="font-weight: 600; color: var(--text-primary);">${destTimeFormatted}</td>
      <td>${usualDose} Units (100%)</td>
    `;
    tbody.appendChild(row);

    // Check if we hit the target local time (within 30 mins)
    const timeDiffMinutes = Math.abs((localHour * 60 + localMinute) - (targetHour * 60 + targetMinute));
    const normalizedDiff = Math.min(timeDiffMinutes, 1440 - timeDiffMinutes);
    if (normalizedDiff <= 30) {
      // Add completion row
      const completionRow = document.createElement("tr");
      completionRow.style.background = "rgba(16, 185, 129, 0.15)";
      completionRow.innerHTML = `
        <td colspan="5" style="color: var(--color-success); text-align: center; font-weight: 600; padding: 0.75rem;">
          ✓ Schedule Aligned to Local Destination Injection Time (${usualTime})
        </td>
      `;
      tbody.appendChild(completionRow);
      break;
    }

    currentDoseUTC = nextDoseUTC;
    dayIndex++;
  }
}

// 7. Initialize and start
document.addEventListener("DOMContentLoaded", () => {
  initializeSelectors();
  updateTimezones();
  recalculate();

  // Load checklist state from localStorage if available
  const checklistIds = ["check-insulin", "check-watches", "check-letter", "check-hypo", "check-monitoring"];
  checklistIds.forEach(id => {
    const el = document.getElementById(id);
    const saved = localStorage.getItem(id);
    if (saved !== null) {
      el.checked = saved === "true";
    }
    el.addEventListener("change", () => {
      localStorage.setItem(id, el.checked);
    });
  });
});
