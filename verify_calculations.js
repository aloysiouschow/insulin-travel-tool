// verify_calculations.js
// This script verifies the calculation logic for the travel insulin dose adjuster.

function calculateSchedule(inputs) {
  const {
    originOffset,      // hours (e.g. +8 for Singapore)
    destOffset,        // hours (e.g. +1 for London)
    departureLocal,    // "YYYY-MM-DDTHH:mm" local to origin
    arrivalLocal,      // "YYYY-MM-DDTHH:mm" local to destination
    usualDose,         // units of insulin
    usualTime          // "HH:mm" usual injection time
  } = inputs;

  // 1. Parse dates to UTC timestamps
  const depUTC = new Date(departureLocal + ":00Z").getTime() - originOffset * 60 * 60 * 1000;
  const arrUTC = new Date(arrivalLocal + ":00Z").getTime() - destOffset * 60 * 60 * 1000;
  
  const flightDurationHours = (arrUTC - depUTC) / (1000 * 60 * 60);
  const tzDifference = destOffset - originOffset;

  // Helper to format timestamps to local strings
  function formatLocal(utcTimestamp, offset) {
    const d = new Date(utcTimestamp + offset * 60 * 60 * 1000);
    const iso = d.toISOString(); // e.g. "2026-06-15T10:00:00.000Z"
    const dateStr = iso.slice(0, 10);
    const timeStr = iso.slice(11, 16);
    return `${dateStr} ${timeStr}`;
  }

  function getStatus(utcTime) {
    if (utcTime < depUTC) return "At Home";
    if (utcTime >= depUTC && utcTime <= arrUTC) return "In Flight";
    return "At Destination";
  }

  // 2. Identify the departure day (D0) calendar date (YYYY-MM-DD)
  const d0DateStr = departureLocal.slice(0, 10);
  const d0DoseLocal = `${d0DateStr}T${usualTime}`;
  const d0DoseUTC = new Date(d0DoseLocal + ":00Z").getTime() - originOffset * 60 * 60 * 1000;

  const results = {
    flightDurationHours,
    tzDifference,
    isWestward: tzDifference < 0,
    isEastward: tzDifference > 0,
    requiresAdjustment: Math.abs(tzDifference) >= 5,
    d0DoseUTC,
    regimens: {}
  };

  // --- REGIMEN A: 24h Spacing + Gradual Shift ---
  // Dose 0: Usual time on D0
  const regAD0_utc = d0DoseUTC;
  const regAD0_dose = usualDose;

  // Dose 1: 24 hours after Dose 0
  const regAD1_utc = regAD0_utc + 24 * 60 * 60 * 1000;
  const regAD1_dose = usualDose;

  // Dose 2: Gradual shift by 1 hour
  let regAD2_utc;
  let regAD2_shiftDirection = "";
  if (Math.abs(tzDifference) < 5) {
    // No adjustment needed, align directly to destination usual time
    // D2 dose is simply usual time in destination
    const d2DateStr = new Date(regAD1_utc + destOffset * 60 * 60 * 1000).toISOString().slice(0, 10);
    regAD2_utc = new Date(`${d2DateStr}T${usualTime}:00Z`).getTime() - destOffset * 60 * 60 * 1000;
    regAD2_shiftDirection = "Align to destination time (no shift needed)";
  } else if (tzDifference < 0) {
    // Westward: Shift by +1 hour (take it 25 hours after last dose)
    regAD2_utc = regAD1_utc + 25 * 60 * 60 * 1000;
    regAD2_shiftDirection = "Shift +1 hour later (25h interval)";
  } else {
    // Eastward: Shift by -1 hour (take it 23 hours after last dose)
    regAD2_utc = regAD1_utc + 23 * 60 * 60 * 1000;
    regAD2_shiftDirection = "Shift -1 hour earlier (23h interval)";
  }
  const regAD2_dose = usualDose;

  results.regimens.regimenA = [
    {
      doseIndex: 0,
      name: "D0 Dose (Departure)",
      utcTime: regAD0_utc,
      homeTime: formatLocal(regAD0_utc, originOffset),
      destTime: formatLocal(regAD0_utc, destOffset),
      status: getStatus(regAD0_utc),
      doseUnits: regAD0_dose,
      dosePercent: 100,
      note: "Take your usual dose at your usual home time."
    },
    {
      doseIndex: 1,
      name: "D1 Dose",
      utcTime: regAD1_utc,
      homeTime: formatLocal(regAD1_utc, originOffset),
      destTime: formatLocal(regAD1_utc, destOffset),
      status: getStatus(regAD1_utc),
      doseUnits: regAD1_dose,
      dosePercent: 100,
      note: "Take your usual dose exactly 24 hours after the last dose."
    },
    {
      doseIndex: 2,
      name: "D2 Dose",
      utcTime: regAD2_utc,
      homeTime: formatLocal(regAD2_utc, originOffset),
      destTime: formatLocal(regAD2_utc, destOffset),
      status: getStatus(regAD2_utc),
      doseUnits: regAD2_dose,
      dosePercent: 100,
      note: `${regAD2_shiftDirection}. Repeat shifting by 1 hour daily until you match your preferred injection time at the destination.`
    }
  ];

  // --- REGIMEN B: 1/2 TDD Reset ---
  if (Math.abs(tzDifference) < 5) {
    // If < 5 zones, Regimen B is identical to normal schedule (no 1/2 TDD needed)
    results.regimens.regimenB = results.regimens.regimenA.map(d => ({
      ...d,
      note: d.doseIndex === 2 ? "Align directly to destination local time." : d.note
    }));
  } else if (tzDifference < 0) {
    // Westward (lengthened day)
    // Dose 0: Usual time on D0
    const regBD0_utc = d0DoseUTC;
    
    // Dose 1: Transition dose. First occurrence of usual injection time in destination local time.
    // Westward: Destination is behind. First local usual time is -tzDifference hours after Dose 0.
    const regBD1_utc = regBD0_utc - tzDifference * 60 * 60 * 1000; // e.g. -(-8) = +8 hours
    const regBD1_dose = usualDose * 0.5;

    // Dose 2: Next day at usual destination time (24 hours after Dose 1)
    const regBD2_utc = regBD1_utc + 24 * 60 * 60 * 1000;
    const regBD2_dose = usualDose;

    results.regimens.regimenB = [
      {
        doseIndex: 0,
        name: "D0 Dose (Departure)",
        utcTime: regBD0_utc,
        homeTime: formatLocal(regBD0_utc, originOffset),
        destTime: formatLocal(regBD0_utc, destOffset),
        status: getStatus(regBD0_utc),
        doseUnits: usualDose,
        dosePercent: 100,
        note: "Take your usual dose at your usual home time."
      },
      {
        doseIndex: 1,
        name: "D0/D1 transition (1/2 TDD)",
        utcTime: regBD1_utc,
        homeTime: formatLocal(regBD1_utc, originOffset),
        destTime: formatLocal(regBD1_utc, destOffset),
        status: getStatus(regBD1_utc),
        doseUnits: regBD1_dose,
        dosePercent: 50,
        note: `Take 1/2 of your usual dose at your preferred local time in the destination country. This bridges the longer day safely.`
      },
      {
        doseIndex: 2,
        name: "D1/D2 Dose",
        utcTime: regBD2_utc,
        homeTime: formatLocal(regBD2_utc, originOffset),
        destTime: formatLocal(regBD2_utc, destOffset),
        status: getStatus(regBD2_utc),
        doseUnits: regBD2_dose,
        dosePercent: 100,
        note: "Resume your full dose at your usual injection time in destination local time."
      }
    ];
  } else {
    // Eastward (shortened day)
    // Dose 0: Usual time on D0
    const regBD0_utc = d0DoseUTC;

    // Dose 1: Transition dose. First occurrence of usual injection time in destination local time.
    // Eastward: Destination is ahead. Next usual time is 24 - tzDifference hours after Dose 0.
    const regBD1_utc = regBD0_utc + (24 - tzDifference) * 60 * 60 * 1000; // e.g. 24 - 8 = 16 hours
    const regBD1_dose = usualDose * 0.5;

    // Dose 2: Next day at usual destination time (24 hours after Dose 1)
    const regBD2_utc = regBD1_utc + 24 * 60 * 60 * 1000;
    const regBD2_dose = usualDose;

    results.regimens.regimenB = [
      {
        doseIndex: 0,
        name: "D0 Dose (Departure)",
        utcTime: regBD0_utc,
        homeTime: formatLocal(regBD0_utc, originOffset),
        destTime: formatLocal(regBD0_utc, destOffset),
        status: getStatus(regBD0_utc),
        doseUnits: usualDose,
        dosePercent: 100,
        note: "Take your usual dose at your usual home time."
      },
      {
        doseIndex: 1,
        name: "D1 transition (1/2 TDD)",
        utcTime: regBD1_utc,
        homeTime: formatLocal(regBD1_utc, originOffset),
        destTime: formatLocal(regBD1_utc, destOffset),
        status: getStatus(regBD1_utc),
        doseUnits: regBD1_dose,
        dosePercent: 50,
        note: `Take 1/2 of your usual dose at your preferred local time in the destination country. This prevents stacking since the interval was shortened to ${24 - tzDifference} hours.`
      },
      {
        doseIndex: 2,
        name: "D2 Dose",
        utcTime: regBD2_utc,
        homeTime: formatLocal(regBD2_utc, originOffset),
        destTime: formatLocal(regBD2_utc, destOffset),
        status: getStatus(regBD2_utc),
        doseUnits: regBD2_dose,
        dosePercent: 100,
        note: "Resume your full dose at your usual injection time in destination local time."
      }
    ];
  }

  return results;
}

// TEST CASES
const testCases = [
  {
    name: "Singapore to London (Westward, -7 hours)",
    inputs: {
      originOffset: 8,
      destOffset: 1,
      departureLocal: "2026-06-15T10:00",
      arrivalLocal: "2026-06-15T16:00",
      usualDose: 20,
      usualTime: "22:00"
    }
  },
  {
    name: "London to Singapore (Eastward, +7 hours)",
    inputs: {
      originOffset: 1,
      destOffset: 8,
      departureLocal: "2026-06-15T10:00",
      arrivalLocal: "2026-06-16T05:00",
      usualDose: 20,
      usualTime: "22:00"
    }
  },
  {
    name: "Singapore to Bangkok (North-South / Short distance, -1 hour)",
    inputs: {
      originOffset: 8,
      destOffset: 7,
      departureLocal: "2026-06-15T10:00",
      arrivalLocal: "2026-06-15T11:15",
      usualDose: 20,
      usualTime: "22:00"
    }
  }
];

testCases.forEach(tc => {
  console.log("======================================================================");
  console.log(`TEST CASE: ${tc.name}`);
  console.log("======================================================================");
  const res = calculateSchedule(tc.inputs);
  console.log(`Flight Duration: ${res.flightDurationHours} hours`);
  console.log(`Timezone Diff: ${res.tzDifference} hours (Requires Adj: ${res.requiresAdjustment})`);
  
  console.log("\n--- REGIMEN A (24h Spacing + Shift) ---");
  res.regimens.regimenA.forEach(d => {
    console.log(`  Dose ${d.doseIndex} [${d.status}]: ${d.doseUnits} units (${d.dosePercent}%)`);
    console.log(`    Home Local: ${d.homeTime} | Dest Local: ${d.destTime}`);
    console.log(`    Note: ${d.note}`);
  });

  console.log("\n--- REGIMEN B (1/2 TDD Reset) ---");
  res.regimens.regimenB.forEach(d => {
    console.log(`  Dose ${d.doseIndex} [${d.status}]: ${d.doseUnits} units (${d.dosePercent}%)`);
    console.log(`    Home Local: ${d.homeTime} | Dest Local: ${d.destTime}`);
    console.log(`    Note: ${d.note}`);
  });
  console.log("\n");
});
