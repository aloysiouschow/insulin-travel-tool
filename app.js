// app.js
// Interactive Travel Insulin Adjustment logic and DOM controller.

// 1. Comprehensive list of countries and their typical timezone offsets (in hours)
const countryPresets = [
  { name: "Singapore", offset: 8 },
  { name: "United Kingdom", offset: 1 },
  { name: "Australia (Sydney)", offset: 10 },
  { name: "Australia (Perth)", offset: 8 },
  { name: "India", offset: 5.5 },
  { name: "United Arab Emirates", offset: 4 },
  { name: "Saudi Arabia", offset: 3 },
  { name: "South Africa", offset: 2 },
  { name: "Germany", offset: 2 },
  { name: "France", offset: 2 },
  { name: "Italy", offset: 2 },
  { name: "Japan", offset: 9 },
  { name: "South Korea", offset: 9 },
  { name: "Thailand", offset: 7 },
  { name: "Vietnam", offset: 7 },
  { name: "Indonesia (Jakarta)", offset: 7 },
  { name: "Philippines", offset: 8 },
  { name: "New Zealand", offset: 12 },
  { name: "USA (Eastern)", offset: -5 },
  { name: "USA (Central)", offset: -6 },
  { name: "USA (Mountain)", offset: -7 },
  { name: "USA (Pacific)", offset: -8 },
  { name: "Canada (Eastern)", offset: -5 },
  { name: "Canada (Pacific)", offset: -8 },
  { name: "Brazil (Brasilia)", offset: -3 },
  { name: "Argentina", offset: -3 },
  { name: "Custom (Select Offset)", offset: 0 }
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

// 2. DOM Elements
const originCountrySelect = document.getElementById("origin-country");
const originOffsetSelect = document.getElementById("origin-offset");
const destCountrySelect = document.getElementById("dest-country");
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

// 3. Populate selectors
function initializeSelectors() {
  // Populate country selects
  countryPresets.forEach((c, idx) => {
    const optOrig = document.createElement("option");
    optOrig.value = idx;
    optOrig.textContent = `${c.name} (${formatOffsetString(c.offset)})`;
    originCountrySelect.appendChild(optOrig);

    const optDest = document.createElement("option");
    optDest.value = idx;
    optDest.textContent = `${c.name} (${formatOffsetString(c.offset)})`;
    destCountrySelect.appendChild(optDest);
  });

  // Populate numeric offset selectors (-12 to +14 in 0.5 increments)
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

  // Set default values (Singapore to UK)
  const defaultOriginIdx = countryPresets.findIndex(c => c.name === "Singapore");
  const defaultDestIdx = countryPresets.findIndex(c => c.name === "United Kingdom");

  originCountrySelect.value = defaultOriginIdx;
  originOffsetSelect.value = countryPresets[defaultOriginIdx].offset;

  destCountrySelect.value = defaultDestIdx;
  destOffsetSelect.value = countryPresets[defaultDestIdx].offset;

  // Set default flight dates: Today at 10:00 SGT, arriving Today at 16:00 BST
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  
  departureInput.value = `${dateStr}T10:00`;
  arrivalInput.value = `${dateStr}T16:00`;
}

// 4. Update Timezone Previews & Handle Synced Selection
function updateTimezonePreviews() {
  const originOffset = parseFloat(originOffsetSelect.value);
  const destOffset = parseFloat(destOffsetSelect.value);

  originTimePreview.textContent = `Home Offset: ${formatOffsetString(originOffset)}`;
  destTimePreview.textContent = `Destination Offset: ${formatOffsetString(destOffset)}`;
}

// Handle country preset change
originCountrySelect.addEventListener("change", () => {
  const selectedIdx = parseInt(originCountrySelect.value);
  const country = countryPresets[selectedIdx];
  if (country.name !== "Custom (Select Offset)") {
    originOffsetSelect.value = country.offset;
  }
  updateTimezonePreviews();
  recalculate();
});

destCountrySelect.addEventListener("change", () => {
  const selectedIdx = parseInt(destCountrySelect.value);
  const country = countryPresets[selectedIdx];
  if (country.name !== "Custom (Select Offset)") {
    destOffsetSelect.value = country.offset;
  }
  updateTimezonePreviews();
  recalculate();
});

// User manually tweaking offset shifts country selection to Custom
originOffsetSelect.addEventListener("change", () => {
  originCountrySelect.value = countryPresets.findIndex(c => c.name === "Custom (Select Offset)");
  updateTimezonePreviews();
  recalculate();
});

destOffsetSelect.addEventListener("change", () => {
  destCountrySelect.value = countryPresets.findIndex(c => c.name === "Custom (Select Offset)");
  updateTimezonePreviews();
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

  // Printable itinerary summary updates
  const origName = countryPresets[originCountrySelect.value].name;
  const destName = countryPresets[destCountrySelect.value].name;
  printItinerarySummary.innerHTML = `
    <strong>Itinerary:</strong> ${origName} (${formatOffsetString(originOffset)}) to ${destName} (${formatOffsetString(destOffset)}) | 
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
      const directionWord = tzDifference < 0 ? "Westward" : "Eastward";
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
      const directionWord = tzDifference < 0 ? "Westward (longer day)" : "Eastward (shorter day)";
      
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
  updateTimezonePreviews();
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
