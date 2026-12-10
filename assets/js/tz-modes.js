(() => {
  "use strict";

  const consoleEl = document.getElementById("tzConsole");
  const C = window.TzChrono;
  if (!consoleEl || !C) return;

  const cfg = window.TZ_CONFIG || {};
  const VALID_MODES = ["myzone", "converter", "utclocal", "meeting", "dst", "unix", "military"];
  const tabs = Array.from(consoleEl.querySelectorAll("button.mode-tab[data-mode]"));
  const panels = Array.from(consoleEl.querySelectorAll("[data-panel]"));

  function resolveInitialMode() {
    const bodyMode = document.body && document.body.dataset ? document.body.dataset.defaultMode : "";
    const candidate = bodyMode || cfg.defaultMode || consoleEl.dataset.defaultMode || "myzone";
    return VALID_MODES.includes(candidate) ? candidate : "myzone";
  }

  let activeMode = resolveInitialMode();
  const detected = C.getDetectedZone();
  const userZone = detected.canonical;

  const FMT_KEY = "tz_fmt_v1";
  let use12h = false;
  try {
    use12h = localStorage.getItem(FMT_KEY) === "12";
  } catch (_) {}

  function setActiveMode(mode) {
    if (!VALID_MODES.includes(mode)) return;
    activeMode = mode;
    consoleEl.dataset.activeMode = mode;
    tabs.forEach((tab) => {
      const isAct = tab.dataset.mode === mode;
      tab.classList.toggle("active", isAct);
      tab.setAttribute("aria-selected", String(isAct));
    });
    panels.forEach((p) => {
      p.hidden = p.dataset.panel !== mode;
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setActiveMode(tab.dataset.mode));
  });

  // --- TAB 1: MY TIME ZONE AUTO-DETECT ---
  const myZoneBadge = document.getElementById("myZoneBadge");
  const clockFmtBtn = document.getElementById("clockFormatToggleBtn");
  const liveLocalClock = document.getElementById("liveLocalClock");
  const liveLocalDate = document.getElementById("liveLocalDate");
  const legacyAliasBadge = document.getElementById("legacyAliasBadge");
  const ianaZoneVal = document.getElementById("ianaZoneVal");
  const ianaRegionSub = document.getElementById("ianaRegionSub");
  const utcOffsetVal = document.getElementById("utcOffsetVal");
  const tzAbbrVal = document.getElementById("tzAbbrVal");
  const dstStatusVal = document.getElementById("dstStatusVal");
  const dstCountdownSub = document.getElementById("dstCountdownSub");
  const liveEpochVal = document.getElementById("liveEpochVal");
  const liveIsoVal = document.getElementById("liveIsoVal");

  const copyIanaBtn = document.getElementById("copyIanaBtn");
  const copyIsoBtn = document.getElementById("copyIsoBtn");
  const copyUtcBtn = document.getElementById("copyUtcBtn");
  const copyEpochBtn = document.getElementById("copyEpochBtn");

  const refNodes = [
    { id: "UTC", timeEl: document.getElementById("refUtcTime"), subEl: document.getElementById("refUtcSub") },
    { id: "America/New_York", timeEl: document.getElementById("refNyTime"), subEl: document.getElementById("refNySub") },
    { id: "Europe/London", timeEl: document.getElementById("refLonTime"), subEl: document.getElementById("refLonSub") },
    { id: "Asia/Tokyo", timeEl: document.getElementById("refTokTime"), subEl: document.getElementById("refTokSub") }
  ];

  let dstInfoMyZone = C.analyzeDst(userZone, new Date());

  if (ianaZoneVal) ianaZoneVal.textContent = userZone;
  if (ianaRegionSub) {
    ianaRegionSub.textContent = detected.isLegacy
      ? `Canonicalized from legacy ${detected.raw}`
      : `Browser Intl IANA ID (${detected.raw})`;
  }
  if (legacyAliasBadge) {
    if (detected.isLegacy) {
      legacyAliasBadge.textContent = `Legacy Alias: ${detected.raw} -> ${userZone}`;
      legacyAliasBadge.hidden = false;
    } else {
      legacyAliasBadge.hidden = true;
    }
  }
  if (myZoneBadge) {
    myZoneBadge.textContent = `Live • ${userZone}`;
    myZoneBadge.className = "status-badge is-ok";
  }

  function syncClockFmtLabel() {
    if (!clockFmtBtn) return;
    clockFmtBtn.textContent = use12h ? "Switch to 24h Clock" : "Switch to 12h AM/PM";
    clockFmtBtn.dataset.format = use12h ? "12" : "24";
  }
  syncClockFmtLabel();

  if (clockFmtBtn) {
    clockFmtBtn.addEventListener("click", () => {
      use12h = !use12h;
      try { localStorage.setItem(FMT_KEY, use12h ? "12" : "24"); } catch (_) {}
      syncClockFmtLabel();
      tickAllClocks();
    });
  }

  if (copyIanaBtn) copyIanaBtn.addEventListener("click", () => C.copyText(copyIanaBtn, userZone));
  if (copyIsoBtn) copyIsoBtn.addEventListener("click", () => C.copyText(copyIsoBtn, C.formatIsoWithOffset(userZone, new Date())));
  if (copyUtcBtn) {
    copyUtcBtn.addEventListener("click", () => {
      const off = C.getOffsetMinutes(userZone, new Date());
      C.copyText(copyUtcBtn, C.formatOffset(off));
    });
  }
  if (copyEpochBtn) copyEpochBtn.addEventListener("click", () => C.copyText(copyEpochBtn, String(Math.floor(Date.now() / 1000))));

  function updateMyZoneTick(now) {
    const disp = C.formatClockDisplay(userZone, now, use12h);
    const offMins = C.getOffsetMinutes(userZone, now);
    const names = C.getTzNames(userZone, now);

    if (liveLocalClock) liveLocalClock.textContent = disp.timeStr;
    if (liveLocalDate) liveLocalDate.textContent = disp.dateStr;
    if (utcOffsetVal) utcOffsetVal.textContent = C.formatOffset(offMins);
    if (tzAbbrVal) tzAbbrVal.textContent = `${names.shortName} • ${names.longName}`;
    if (liveEpochVal) liveEpochVal.textContent = String(Math.floor(now.getTime() / 1000));
    if (liveIsoVal) liveIsoVal.textContent = C.formatIsoWithOffset(userZone, now);

    if (dstStatusVal && dstCountdownSub) {
      if (!dstInfoMyZone.observesDst) {
        dstStatusVal.textContent = "Standard (No DST)";
        dstCountdownSub.textContent = "Year-round fixed UTC offset";
      } else {
        dstStatusVal.textContent = dstInfoMyZone.isDstActive ? "DST Active (+1h)" : "Standard Time";
        if (dstInfoMyZone.nextTransitionDate) {
          const remain = dstInfoMyZone.nextTransitionDate.getTime() - now.getTime();
          if (remain <= 0) {
            dstInfoMyZone = C.analyzeDst(userZone, now);
          } else {
            const nextStr = new Intl.DateTimeFormat("en-US", {
              timeZone: userZone,
              month: "short",
              day: "numeric",
              year: "numeric"
            }).format(dstInfoMyZone.nextTransitionDate);
            const arrow = dstInfoMyZone.deltaMinutes > 0 ? "+1h" : "-1h";
            dstCountdownSub.textContent = `Next (${arrow}): ${nextStr} in ${C.formatCountdown(remain)}`;
          }
        } else {
          dstCountdownSub.textContent = "No transition within 365 days";
        }
      }
    }

    refNodes.forEach((r) => {
      if (!r.timeEl) return;
      const rDisp = C.formatClockDisplay(r.id, now, use12h);
      const rOff = C.formatOffset(C.getOffsetMinutes(r.id, now));
      r.timeEl.textContent = rDisp.timeStr;
      if (r.subEl) r.subEl.textContent = `${rOff} • ${rDisp.shortDateStr}`;
    });
  }

  // --- TAB 2: TIME ZONE CONVERTER ---
  const convDateTimeInput = document.getElementById("convDateTimeInput");
  const convFromSelect = document.getElementById("convFromSelect");
  const convToSelect = document.getElementById("convToSelect");
  const convSwapBtn = document.getElementById("convSwapBtn");
  const convNowBtn = document.getElementById("convNowBtn");
  const convResultMain = document.getElementById("convResultMain");
  const convDiffReadout = document.getElementById("convDiffReadout");
  const convMultiBody = document.getElementById("convMultiBody");

  function setConvInputToNow() {
    if (!convDateTimeInput) return;
    const fromTz = (convFromSelect && convFromSelect.value) || userZone;
    const p = C.formatClockDisplay(fromTz, new Date(), false).parts;
    convDateTimeInput.value = `${String(p.year).padStart(4, "0")}-${C.pad2(p.month)}-${C.pad2(p.day)}T${C.pad2(p.hour)}:${C.pad2(p.minute)}`;
  }

  if (convFromSelect && convToSelect) {
    C.populateZoneSelect(convFromSelect, userZone);
    C.populateZoneSelect(convToSelect, userZone);
    convFromSelect.value = userZone;
    convToSelect.value = userZone === "America/New_York" ? "Europe/London" : "America/New_York";
    setConvInputToNow();
  }

  const MULTI_COMPARE_ZONES = [
    "UTC",
    "America/New_York",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Berlin",
    "Asia/Dubai",
    "Asia/Kolkata",
    "Asia/Tokyo",
    "Australia/Sydney"
  ];

  function runConverter() {
    if (!convDateTimeInput || !convFromSelect || !convToSelect) return;
    const val = String(convDateTimeInput.value || "").trim();
    const m = val.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    const fromTz = convFromSelect.value || userZone;
    const toTz = convToSelect.value || "UTC";

    const targetDate = m
      ? C.zonedWallToUtcDate(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), 0, fromTz)
      : new Date();

    const fromDisp = C.formatClockDisplay(fromTz, targetDate, false);
    const toDisp24 = C.formatClockDisplay(toTz, targetDate, false);
    const toDisp12 = C.formatClockDisplay(toTz, targetDate, true);
    const fromOff = C.getOffsetMinutes(fromTz, targetDate);
    const toOff = C.getOffsetMinutes(toTz, targetDate);
    const toNames = C.getTzNames(toTz, targetDate);
    const diffMins = toOff - fromOff;

    if (convResultMain) {
      convResultMain.textContent = `${C.formatShortTime(fromTz, targetDate, true)} (${fromDisp.shortDateStr}) in ${fromTz} = ${C.formatShortTime(toTz, targetDate, true)} / ${C.formatShortTime(toTz, targetDate, false)} (${toDisp24.dateStr}) in ${toTz} [${toNames.shortName}, ${C.formatOffset(toOff)}]`;
    }
    if (convDiffReadout) {
      convDiffReadout.textContent = `${toTz} is ${C.formatHourDiff(diffMins)} compared to ${fromTz}`;
      convDiffReadout.className = "status-badge is-info";
    }

    if (convMultiBody) {
      const list = MULTI_COMPARE_ZONES.includes(toTz) ? MULTI_COMPARE_ZONES : [toTz, ...MULTI_COMPARE_ZONES];
      convMultiBody.innerHTML = "";
      list.forEach((z) => {
        const d24 = C.formatShortTime(z, targetDate, false);
        const d12 = C.formatShortTime(z, targetDate, true);
        const dDate = C.formatClockDisplay(z, targetDate, false).shortDateStr;
        const zOff = C.getOffsetMinutes(z, targetDate);
        const zNames = C.getTzNames(z, targetDate);
        const tr = document.createElement("tr");
        tr.innerHTML = `<td><strong>${z}</strong></td><td class="mono-cell">${d24}</td><td>${d12}</td><td>${dDate}</td><td class="mono-cell">${C.formatOffset(zOff)} (${zNames.shortName})</td>`;
        convMultiBody.appendChild(tr);
      });
    }
  }

  if (convDateTimeInput) convDateTimeInput.addEventListener("input", runConverter);
  if (convFromSelect) convFromSelect.addEventListener("change", runConverter);
  if (convToSelect) convToSelect.addEventListener("change", runConverter);
  if (convSwapBtn && convFromSelect && convToSelect) {
    convSwapBtn.addEventListener("click", () => {
      const tmp = convFromSelect.value;
      convFromSelect.value = convToSelect.value;
      convToSelect.value = tmp;
      runConverter();
    });
  }
  if (convNowBtn) {
    convNowBtn.addEventListener("click", () => {
      setConvInputToNow();
      runConverter();
    });
  }
  runConverter();

  // --- TAB 3: UTC TO LOCAL TIME ---
  const utcLiveClock = document.getElementById("utcLiveClock");
  const utcLiveDate = document.getElementById("utcLiveDate");
  const utcLocalDetectedBadge = document.getElementById("utcLocalDetectedBadge");
  const utcTimeInput = document.getElementById("utcTimeInput");
  const utcTargetZoneSelect = document.getElementById("utcTargetZoneSelect");
  const utcConvertBtn = document.getElementById("utcConvertBtn");
  const utcConvertResult = document.getElementById("utcConvertResult");
  const utc24TableBody = document.getElementById("utc24TableBody");

  if (utcTargetZoneSelect) {
    C.populateZoneSelect(utcTargetZoneSelect, userZone);
    utcTargetZoneSelect.value = userZone;
  }

  function updateUtcLive(now) {
    const u = C.formatClockDisplay("UTC", now, false);
    if (utcLiveClock) utcLiveClock.textContent = `${u.timeStr} UTC`;
    if (utcLiveDate) utcLiveDate.textContent = `${u.dateStr} • ${C.formatIsoWithOffset("UTC", now)}`;
    if (utcLocalDetectedBadge) {
      const off = C.formatOffset(C.getOffsetMinutes(userZone, now));
      utcLocalDetectedBadge.textContent = `Local: ${userZone} (${off})`;
    }
  }

  function runUtcLocalConverter() {
    const targetTz = (utcTargetZoneSelect && utcTargetZoneSelect.value) || userZone;
    const rawTime = String(utcTimeInput ? utcTimeInput.value : "14:00").trim() || "14:00";
    const m = rawTime.match(/^(\d{1,2}):(\d{2})/);
    const hh = m ? Math.min(23, Math.max(0, Number(m[1]))) : 14;
    const mm = m ? Math.min(59, Math.max(0, Number(m[2]))) : 0;

    const nowUtcParts = C.formatClockDisplay("UTC", new Date(), false).parts;
    const utcInstant = new Date(Date.UTC(nowUtcParts.year, nowUtcParts.month - 1, nowUtcParts.day, hh, mm, 0));
    const loc24 = C.formatShortTime(targetTz, utcInstant, false);
    const loc12 = C.formatShortTime(targetTz, utcInstant, true);
    const locParts = C.formatClockDisplay(targetTz, utcInstant, false).parts;

    const utcDayNum = Date.UTC(nowUtcParts.year, nowUtcParts.month - 1, nowUtcParts.day);
    const locDayNum = Date.UTC(locParts.year, locParts.month - 1, locParts.day);
    const dayShift = Math.round((locDayNum - utcDayNum) / 86400000);
    const dayText = dayShift === 0 ? "Same Day" : (dayShift > 0 ? "+1 Day (Next Day)" : "-1 Day (Previous Day)");

    if (utcConvertResult) {
      utcConvertResult.textContent = `${C.pad2(hh)}:${C.pad2(mm)} UTC = ${loc12} (${loc24}) in ${targetTz} • ${dayText}`;
    }

    if (utc24TableBody) {
      utc24TableBody.innerHTML = "";
      for (let h = 0; h < 24; h += 1) {
        const rowUtc = new Date(Date.UTC(nowUtcParts.year, nowUtcParts.month - 1, nowUtcParts.day, h, 0, 0));
        const r24 = C.formatShortTime(targetTz, rowUtc, false);
        const r12 = C.formatShortTime(targetTz, rowUtc, true);
        const rParts = C.formatClockDisplay(targetTz, rowUtc, false).parts;
        const rDayNum = Date.UTC(rParts.year, rParts.month - 1, rParts.day);
        const rShift = Math.round((rDayNum - utcDayNum) / 86400000);
        const rShiftTxt = rShift === 0 ? "Same Day" : (rShift > 0 ? "+1 Day" : "-1 Day");
        const tr = document.createElement("tr");
        if (h === hh) tr.style.background = "rgba(159, 18, 57, 0.07)";
        tr.innerHTML = `<td class="mono-cell">${C.pad2(h)}:00 UTC</td><td class="mono-cell">${r24}</td><td>${r12}</td><td>${rShiftTxt}</td>`;
        utc24TableBody.appendChild(tr);
      }
    }
  }

  if (utcTimeInput) utcTimeInput.addEventListener("input", runUtcLocalConverter);
  if (utcTargetZoneSelect) utcTargetZoneSelect.addEventListener("change", runUtcLocalConverter);
  if (utcConvertBtn) utcConvertBtn.addEventListener("click", runUtcLocalConverter);
  Array.from(consoleEl.querySelectorAll(".utc-chip[data-utc]")).forEach((chip) => {
    chip.addEventListener("click", () => {
      if (utcTimeInput) utcTimeInput.value = chip.dataset.utc;
      runUtcLocalConverter();
    });
  });
  runUtcLocalConverter();

  // --- TAB 4: MULTI-CITY MEETING TIME ZONE PLANNER ---
  const meetingDateInput = document.getElementById("meetingDateInput");
  const meetingAddSelect = document.getElementById("meetingAddSelect");
  const meetingAddBtn = document.getElementById("meetingAddBtn");
  const meetingBestSlotBtn = document.getElementById("meetingBestSlotBtn");
  const meetingCopyBtn = document.getElementById("meetingCopyBtn");
  const meetingHourSlider = document.getElementById("meetingHourSlider");
  const meetingSelectedLabel = document.getElementById("meetingSelectedLabel");
  const meetingCitiesList = document.getElementById("meetingCitiesList");

  const defaultMeetingCities = [userZone];
  ["America/New_York", "Europe/London", "Asia/Tokyo"].forEach((z) => {
    if (defaultMeetingCities.length < 3 && !defaultMeetingCities.includes(z)) {
      defaultMeetingCities.push(z);
    }
  });
  let meetingCities = defaultMeetingCities.slice();

  if (meetingAddSelect) {
    C.populateZoneSelect(meetingAddSelect, userZone);
    meetingAddSelect.value = "Asia/Tokyo";
  }
  if (meetingDateInput) {
    const np = C.formatClockDisplay(userZone, new Date(), false).parts;
    meetingDateInput.value = `${String(np.year).padStart(4, "0")}-${C.pad2(np.month)}-${C.pad2(np.day)}`;
  }

  function getMeetingAnchorDate(slotIdx) {
    const dateVal = String(meetingDateInput ? meetingDateInput.value : "").trim();
    const m = dateVal.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const nowP = C.formatClockDisplay("UTC", new Date(), false).parts;
    const yr = m ? Number(m[1]) : nowP.year;
    const mo = m ? Number(m[2]) : nowP.month;
    const da = m ? Number(m[3]) : nowP.day;
    const totalMins = Math.max(0, Math.min(95, Number(slotIdx))) * 15;
    const hh = Math.floor(totalMins / 60);
    const mm = totalMins % 60;
    return new Date(Date.UTC(yr, mo - 1, da, hh, mm, 0));
  }

  function classifyWorkHour(hour24) {
    if (hour24 >= 9 && hour24 < 17) return { cls: "is-work", badge: "is-ok", label: "Work Hours (9-5)" };
    if ((hour24 >= 7 && hour24 < 9) || (hour24 >= 17 && hour24 < 21)) {
      return { cls: "is-edge", badge: "is-warn", label: "Extended Hours" };
    }
    return { cls: "is-night", badge: "is-err", label: "Off Hours" };
  }

  function renderMeetingPlanner() {
    if (!meetingCitiesList || !meetingHourSlider) return;
    const slotIdx = Number(meetingHourSlider.value || 56);
    const anchorDate = getMeetingAnchorDate(slotIdx);
    const anchorUtc = C.formatShortTime("UTC", anchorDate, false);
    const baseParts = C.formatClockDisplay("UTC", anchorDate, false).parts;
    const baseDay = Date.UTC(baseParts.year, baseParts.month - 1, baseParts.day);

    let workCount = 0;
    meetingCitiesList.innerHTML = "";

    meetingCities.forEach((tz, idx) => {
      const p = C.formatClockDisplay(tz, anchorDate, false).parts;
      const t24 = C.formatShortTime(tz, anchorDate, false);
      const t12 = C.formatShortTime(tz, anchorDate, true);
      const shortD = C.formatClockDisplay(tz, anchorDate, false).shortDateStr;
      const off = C.formatOffset(C.getOffsetMinutes(tz, anchorDate));
      const status = classifyWorkHour(p.hour);
      if (status.cls === "is-work") workCount += 1;

      const row = document.createElement("div");
      row.className = "meeting-city-row";

      const top = document.createElement("div");
      top.className = "meeting-city-top";

      const meta = document.createElement("div");
      meta.className = "meeting-city-meta";
      const nameSpan = document.createElement("span");
      nameSpan.className = "meeting-city-name";
      nameSpan.textContent = tz;
      const offSpan = document.createElement("span");
      offSpan.className = "status-badge";
      offSpan.textContent = off;
      const workSpan = document.createElement("span");
      workSpan.className = `status-badge ${status.badge}`;
      workSpan.textContent = status.label;
      meta.append(nameSpan, offSpan, workSpan);

      const right = document.createElement("div");
      right.className = "meeting-city-meta";
      const timeSpan = document.createElement("span");
      timeSpan.className = "meeting-city-time";
      timeSpan.textContent = `${t12} (${t24}) • ${shortD}`;
      right.appendChild(timeSpan);

      if (meetingCities.length > 1) {
        const rmBtn = document.createElement("button");
        rmBtn.type = "button";
        rmBtn.className = "btn btn-outline btn-sm";
        rmBtn.textContent = "Remove";
        rmBtn.setAttribute("aria-label", `Remove ${tz}`);
        rmBtn.addEventListener("click", () => {
          meetingCities.splice(idx, 1);
          renderMeetingPlanner();
        });
        right.appendChild(rmBtn);
      }

      top.append(meta, right);
      row.appendChild(top);

      // 24-hour responsive heat strip (click any hour to jump slider cleanly, 0px overflow)
      const strip = document.createElement("div");
      strip.className = "heat-strip";
      const selectedHour = Math.floor(slotIdx / 4);
      for (let utcH = 0; utcH < 24; utcH += 1) {
        const cellDate = new Date(baseDay + utcH * 3600000);
        const cp = C.formatClockDisplay(tz, cellDate, false).parts;
        const cStatus = classifyWorkHour(cp.hour);
        const cellBtn = document.createElement("button");
        cellBtn.type = "button";
        cellBtn.className = `heat-cell ${cStatus.cls}${utcH === selectedHour ? " is-selected" : ""}`;
        cellBtn.title = `${tz}: ${C.pad2(cp.hour)}:00 (${C.pad2(utcH)}:00 UTC)`;
        cellBtn.setAttribute("aria-label", `${tz} ${C.pad2(cp.hour)}:00`);
        cellBtn.addEventListener("click", () => {
          meetingHourSlider.value = String(utcH * 4);
          renderMeetingPlanner();
        });
        strip.appendChild(cellBtn);
      }
      row.appendChild(strip);
      meetingCitiesList.appendChild(row);
    });

    if (meetingSelectedLabel) {
      meetingSelectedLabel.textContent = `Selected: ${anchorUtc} UTC • ${workCount}/${meetingCities.length} cities in 09:00-17:00 Work Hours`;
    }
  }

  if (meetingHourSlider) meetingHourSlider.addEventListener("input", renderMeetingPlanner);
  if (meetingDateInput) meetingDateInput.addEventListener("change", renderMeetingPlanner);
  if (meetingAddBtn && meetingAddSelect) {
    meetingAddBtn.addEventListener("click", () => {
      const z = meetingAddSelect.value;
      if (z && !meetingCities.includes(z) && meetingCities.length < 8) {
        meetingCities.push(z);
        renderMeetingPlanner();
      }
    });
  }
  if (meetingBestSlotBtn && meetingHourSlider) {
    meetingBestSlotBtn.addEventListener("click", () => {
      let bestSlot = Number(meetingHourSlider.value || 56);
      let bestScore = -1;
      for (let s = 0; s < 96; s += 2) {
        const d = getMeetingAnchorDate(s);
        let score = 0;
        meetingCities.forEach((tz) => {
          const h = C.formatClockDisplay(tz, d, false).parts.hour;
          if (h >= 9 && h < 17) score += 3;
          else if ((h >= 8 && h < 9) || (h >= 17 && h < 19)) score += 1;
        });
        if (score > bestScore) {
          bestScore = score;
          bestSlot = s;
        }
      }
      meetingHourSlider.value = String(bestSlot);
      renderMeetingPlanner();
    });
  }
  if (meetingCopyBtn && meetingHourSlider) {
    meetingCopyBtn.addEventListener("click", () => {
      const anchorDate = getMeetingAnchorDate(meetingHourSlider.value || 56);
      const lines = [`Meeting Time Summary (${C.formatShortTime("UTC", anchorDate, false)} UTC):`];
      meetingCities.forEach((tz) => {
        const d12 = C.formatShortTime(tz, anchorDate, true);
        const d24 = C.formatShortTime(tz, anchorDate, false);
        const dStr = C.formatClockDisplay(tz, anchorDate, false).shortDateStr;
        const off = C.formatOffset(C.getOffsetMinutes(tz, anchorDate));
        lines.push(`- ${tz}: ${d12} (${d24}) on ${dStr} [${off}]`);
      });
      C.copyText(meetingCopyBtn, lines.join("\n"));
    });
  }
  renderMeetingPlanner();

  // --- TAB 5: DAYLIGHT SAVING TIME CHECKER ---
  const dstZoneSelect = document.getElementById("dstZoneSelect");
  const dstCheckBtn = document.getElementById("dstCheckBtn");
  const dstInspectStatusBadge = document.getElementById("dstInspectStatusBadge");
  const dstInspectOffset = document.getElementById("dstInspectOffset");
  const dstInspectNextDate = document.getElementById("dstInspectNextDate");
  const dstInspectCountdown = document.getElementById("dstInspectCountdown");
  const dstInspectDirection = document.getElementById("dstInspectDirection");
  const dstMatrixBody = document.getElementById("dstMatrixBody");

  let inspectedDstState = null;

  if (dstZoneSelect) {
    C.populateZoneSelect(dstZoneSelect, userZone);
    dstZoneSelect.value = userZone;
  }

  const DST_MATRIX_ZONES = [
    "America/New_York",
    "America/Chicago",
    "America/Denver",
    "America/Los_Angeles",
    "America/Phoenix",
    "Pacific/Honolulu",
    "Europe/London",
    "Europe/Berlin",
    "Australia/Sydney",
    "Asia/Kolkata",
    "Asia/Tokyo"
  ];

  function renderDstInspector() {
    const tz = (dstZoneSelect && dstZoneSelect.value) || userZone;
    const now = new Date();
    const info = C.analyzeDst(tz, now);
    const names = C.getTzNames(tz, now);
    inspectedDstState = { tz, info };

    if (dstInspectStatusBadge) {
      if (!info.observesDst) {
        dstInspectStatusBadge.textContent = "No DST Observed (Fixed Offset)";
        dstInspectStatusBadge.className = "status-badge is-info";
      } else if (info.isDstActive) {
        dstInspectStatusBadge.textContent = "DST Active (Daylight Time)";
        dstInspectStatusBadge.className = "status-badge is-ok";
      } else {
        dstInspectStatusBadge.textContent = "Standard Time (DST Inactive)";
        dstInspectStatusBadge.className = "status-badge is-warn";
      }
    }

    if (dstInspectOffset) {
      dstInspectOffset.textContent = `${C.formatOffset(info.currentOffset)} (${names.shortName}) • Std: ${C.formatOffset(info.stdOffset)}`;
    }

    if (dstInspectDirection && dstInspectNextDate) {
      if (!info.observesDst || !info.nextTransitionDate) {
        dstInspectDirection.textContent = "No seasonal clock change";
        dstInspectNextDate.textContent = "Clocks never change in this zone";
      } else {
        const dir = info.deltaMinutes > 0 ? "Spring Forward (+1 hour)" : "Fall Back (-1 hour)";
        dstInspectDirection.textContent = `${dir} -> ${C.formatOffset(info.afterOffset)}`;
        const fmtNext = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }).format(info.nextTransitionDate);
        dstInspectNextDate.textContent = `${fmtNext} (${tz})`;
      }
    }
    updateDstCountdownTick(now);
  }

  function updateDstCountdownTick(now) {
    if (!dstInspectCountdown || !inspectedDstState) return;
    const info = inspectedDstState.info;
    if (!info.observesDst || !info.nextTransitionDate) {
      dstInspectCountdown.textContent = "None (Fixed Year-Round)";
      return;
    }
    const diff = info.nextTransitionDate.getTime() - now.getTime();
    if (diff <= 0) {
      renderDstInspector();
      return;
    }
    dstInspectCountdown.textContent = C.formatCountdown(diff);
  }

  function renderDstMatrix() {
    if (!dstMatrixBody) return;
    const now = new Date();
    dstMatrixBody.innerHTML = "";
    DST_MATRIX_ZONES.forEach((tz) => {
      const info = C.analyzeDst(tz, now);
      const names = C.getTzNames(tz, now);
      const statusTxt = !info.observesDst
        ? "No DST"
        : (info.isDstActive ? "DST Active" : "Standard Time");
      const nextTxt = info.nextTransitionDate
        ? new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "short", day: "numeric", year: "numeric" }).format(info.nextTransitionDate)
        : "Fixed Year-Round";
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${tz}</strong></td><td class="mono-cell">${names.shortName}</td><td class="mono-cell">${C.formatOffset(info.currentOffset)}</td><td>${statusTxt}</td><td>${nextTxt}</td>`;
      dstMatrixBody.appendChild(tr);
    });
  }

  if (dstZoneSelect) dstZoneSelect.addEventListener("change", renderDstInspector);
  if (dstCheckBtn) dstCheckBtn.addEventListener("click", renderDstInspector);
  renderDstInspector();
  renderDstMatrix();

  // --- TAB 6: UNIX TIMESTAMP & DISCORD GENERATOR ---
  const unixLiveSeconds = document.getElementById("unixLiveSeconds");
  const unixLiveMillis = document.getElementById("unixLiveMillis");
  const unixCopyNowBtn = document.getElementById("unixCopyNowBtn");
  const unixInput = document.getElementById("unixInput");
  const unixUnitSelect = document.getElementById("unixUnitSelect");
  const unixConvertBtn = document.getElementById("unixConvertBtn");
  const unixUseNowBtn = document.getElementById("unixUseNowBtn");
  const unixOutUtc = document.getElementById("unixOutUtc");
  const unixOutLocal = document.getElementById("unixOutLocal");
  const unixOutIso = document.getElementById("unixOutIso");
  const unixOutRelative = document.getElementById("unixOutRelative");
  const unixDateInput = document.getElementById("unixDateInput");
  const unixDateZoneSelect = document.getElementById("unixDateZoneSelect");
  const unixDateToEpochBtn = document.getElementById("unixDateToEpochBtn");
  const unixOutEpochSec = document.getElementById("unixOutEpochSec");
  const unixOutEpochMs = document.getElementById("unixOutEpochMs");
  const discordTagGrid = document.getElementById("discordTagGrid");

  function formatRelativeFromMs(ms) {
    const diffSec = Math.round((ms - Date.now()) / 1000);
    const abs = Math.abs(diffSec);
    if (abs < 60) return diffSec >= 0 ? `in ${abs} seconds` : `${abs} seconds ago`;
    const mins = Math.round(abs / 60);
    if (mins < 60) return diffSec >= 0 ? `in ${mins} minutes` : `${mins} minutes ago`;
    const hrs = Math.round(abs / 3600);
    if (hrs < 48) return diffSec >= 0 ? `in ${hrs} hours` : `${hrs} hours ago`;
    const days = Math.round(abs / 86400);
    return diffSec >= 0 ? `in ${days} days` : `${days} days ago`;
  }

  function renderDiscordTags(unixSec) {
    if (!discordTagGrid) return;
    const d = new Date(unixSec * 1000);
    const specs = [
      { flag: "F", label: "Full Date & Time", preview: new Intl.DateTimeFormat("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d) },
      { flag: "R", label: "Relative Countdown", preview: formatRelativeFromMs(unixSec * 1000) },
      { flag: "t", label: "Short Time", preview: new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(d) },
      { flag: "D", label: "Long Date", preview: new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(d) },
      { flag: "f", label: "Short Date & Time", preview: new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d) },
      { flag: "T", label: "Long Time (Seconds)", preview: new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(d) }
    ];
    discordTagGrid.innerHTML = "";
    specs.forEach((sp) => {
      const tag = `<t:${unixSec}:${sp.flag}>`;
      const card = document.createElement("div");
      card.className = "discord-card";

      const left = document.createElement("div");
      const code = document.createElement("code");
      code.id = `discordTag${sp.flag}`;
      code.textContent = tag;
      const prev = document.createElement("span");
      prev.className = "discord-preview";
      prev.textContent = `${sp.label}: ${sp.preview}`;
      left.append(code, prev);

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn btn-secondary btn-sm";
      copyBtn.dataset.discordFlag = sp.flag;
      copyBtn.textContent = "Copy Tag";
      copyBtn.addEventListener("click", () => C.copyText(copyBtn, tag));

      card.append(left, copyBtn);
      discordTagGrid.appendChild(card);
    });
  }

  function convertEpochToHuman() {
    if (!unixInput) return;
    const raw = String(unixInput.value || "").trim();
    const num = Number(raw);
    if (!raw || !Number.isFinite(num)) {
      if (unixOutUtc) unixOutUtc.textContent = "Enter a valid numeric Unix timestamp.";
      return;
    }
    const mode = (unixUnitSelect && unixUnitSelect.value) || "auto";
    let ms = num;
    if (mode === "s") ms = num * 1000;
    else if (mode === "ms") ms = num;
    else {
      const digits = Math.abs(Math.trunc(num)).toString().length;
      if (digits <= 10) ms = num * 1000;
      else if (digits <= 13) ms = num;
      else ms = Math.round(num / 1000);
    }
    const d = new Date(ms);
    const sec = Math.floor(ms / 1000);
    if (Number.isNaN(d.getTime())) {
      if (unixOutUtc) unixOutUtc.textContent = "Timestamp out of JavaScript Date range.";
      return;
    }
    if (unixOutUtc) unixOutUtc.textContent = d.toUTCString();
    if (unixOutLocal) unixOutLocal.textContent = `${C.formatClockDisplay(userZone, d, false).dateStr} ${C.formatClockDisplay(userZone, d, false).timeStr} (${userZone})`;
    if (unixOutIso) unixOutIso.textContent = d.toISOString();
    if (unixOutRelative) unixOutRelative.textContent = formatRelativeFromMs(ms);
    renderDiscordTags(sec);
  }

  function convertDateToEpoch() {
    if (!unixDateInput) return;
    const val = String(unixDateInput.value || "").trim();
    const m = val.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return;
    const tzMode = (unixDateZoneSelect && unixDateZoneSelect.value) || "local";
    const tz = tzMode === "utc" ? "UTC" : userZone;
    const d = C.zonedWallToUtcDate(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), 0, tz);
    const sec = Math.floor(d.getTime() / 1000);
    if (unixOutEpochSec) unixOutEpochSec.textContent = String(sec);
    if (unixOutEpochMs) unixOutEpochMs.textContent = String(d.getTime());
    if (unixInput) unixInput.value = String(sec);
    renderDiscordTags(sec);
  }

  if (unixInput) {
    unixInput.value = String(Math.floor(Date.now() / 1000));
    unixInput.addEventListener("input", convertEpochToHuman);
  }
  if (unixUnitSelect) unixUnitSelect.addEventListener("change", convertEpochToHuman);
  if (unixConvertBtn) unixConvertBtn.addEventListener("click", convertEpochToHuman);
  if (unixUseNowBtn) {
    unixUseNowBtn.addEventListener("click", () => {
      if (unixInput) unixInput.value = String(Math.floor(Date.now() / 1000));
      convertEpochToHuman();
    });
  }
  if (unixCopyNowBtn) {
    unixCopyNowBtn.addEventListener("click", () => C.copyText(unixCopyNowBtn, String(Math.floor(Date.now() / 1000))));
  }
  if (unixDateInput) {
    const p = C.formatClockDisplay(userZone, new Date(), false).parts;
    unixDateInput.value = `${String(p.year).padStart(4, "0")}-${C.pad2(p.month)}-${C.pad2(p.day)}T${C.pad2(p.hour)}:${C.pad2(p.minute)}`;
  }
  if (unixDateToEpochBtn) unixDateToEpochBtn.addEventListener("click", convertDateToEpoch);
  if (unixDateZoneSelect) unixDateZoneSelect.addEventListener("change", convertDateToEpoch);
  convertEpochToHuman();

  // --- TAB 7: MILITARY TIME CONVERTER ---
  const milInput = document.getElementById("milInput");
  const milTo12Btn = document.getElementById("milTo12Btn");
  const stdHourSelect = document.getElementById("stdHourSelect");
  const stdMinInput = document.getElementById("stdMinInput");
  const stdAmPmSelect = document.getElementById("stdAmPmSelect");
  const stdToMilBtn = document.getElementById("stdToMilBtn");
  const milResult24 = document.getElementById("milResult24");
  const milResult12 = document.getElementById("milResult12");
  const milSpoken = document.getElementById("milSpoken");
  const milZuluNote = document.getElementById("milZuluNote");
  const mil24ChartBody = document.getElementById("mil24ChartBody");

  function displayMilitaryPair(h24, m) {
    const milCode = `${C.pad2(h24)}${C.pad2(m)}`;
    const iso24 = `${C.pad2(h24)}:${C.pad2(m)}`;
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    const str12 = `${h12}:${C.pad2(m)} ${ampm}`;
    if (milResult24) milResult24.textContent = `${milCode} (${iso24})`;
    if (milResult12) milResult12.textContent = str12;
    if (milSpoken) milSpoken.textContent = C.formatMilitarySpoken(h24, m);
    if (milZuluNote) milZuluNote.textContent = `Zulu format: ${milCode}Z • Spoken: "${C.formatMilitarySpoken(h24, m)}"`;
    if (stdHourSelect) stdHourSelect.value = String(h12);
    if (stdMinInput) stdMinInput.value = C.pad2(m);
    if (stdAmPmSelect) stdAmPmSelect.value = ampm;
  }

  function convertMilitaryTo12() {
    if (!milInput) return;
    const raw = String(milInput.value || "").replace(/[^0-9]/g, "");
    let h = 18;
    let m = 0;
    if (raw.length === 4) {
      h = Number(raw.slice(0, 2));
      m = Number(raw.slice(2, 4));
    } else if (raw.length === 3) {
      h = Number(raw.slice(0, 1));
      m = Number(raw.slice(1, 3));
    } else if (raw.length === 1 || raw.length === 2) {
      h = Number(raw);
      m = 0;
    }
    if (!Number.isFinite(h) || h < 0 || h > 23 || !Number.isFinite(m) || m < 0 || m > 59) {
      if (milResult12) milResult12.textContent = "Invalid (Use 0000 to 2359)";
      return;
    }
    displayMilitaryPair(h, m);
  }

  function convert12ToMilitary() {
    const h12 = Number(stdHourSelect ? stdHourSelect.value : 6);
    const min = Math.max(0, Math.min(59, Number(stdMinInput ? stdMinInput.value : 0) || 0));
    const ampm = (stdAmPmSelect && stdAmPmSelect.value) === "PM" ? "PM" : "AM";
    let h24 = h12 % 12;
    if (ampm === "PM") h24 += 12;
    if (milInput) milInput.value = `${C.pad2(h24)}${C.pad2(min)}`;
    displayMilitaryPair(h24, min);
  }

  function renderMilitaryChart() {
    if (!mil24ChartBody) return;
    mil24ChartBody.innerHTML = "";
    for (let h = 0; h < 24; h += 1) {
      const code = `${C.pad2(h)}00`;
      const iso = `${C.pad2(h)}:00`;
      const ampm = h >= 12 ? "PM" : "AM";
      const h12 = `${h % 12 || 12}:00 ${ampm}`;
      const spoken = C.formatMilitarySpoken(h, 0);
      const tr = document.createElement("tr");
      tr.innerHTML = `<td class="mono-cell"><strong>${code}</strong></td><td class="mono-cell">${iso}</td><td>${h12}</td><td>${spoken}</td>`;
      mil24ChartBody.appendChild(tr);
    }
  }

  if (milTo12Btn) milTo12Btn.addEventListener("click", convertMilitaryTo12);
  if (milInput) milInput.addEventListener("input", convertMilitaryTo12);
  if (stdToMilBtn) stdToMilBtn.addEventListener("click", convert12ToMilitary);
  if (stdHourSelect) stdHourSelect.addEventListener("change", convert12ToMilitary);
  if (stdMinInput) stdMinInput.addEventListener("input", convert12ToMilitary);
  if (stdAmPmSelect) stdAmPmSelect.addEventListener("change", convert12ToMilitary);
  Array.from(consoleEl.querySelectorAll(".mil-chip[data-mil]")).forEach((chip) => {
    chip.addEventListener("click", () => {
      if (milInput) milInput.value = chip.dataset.mil;
      convertMilitaryTo12();
    });
  });
  convertMilitaryTo12();
  renderMilitaryChart();

  // --- GLOBAL LIVE TICKER ---
  function tickAllClocks() {
    const now = new Date();
    updateMyZoneTick(now);
    updateUtcLive(now);
    updateDstCountdownTick(now);
    if (unixLiveSeconds) unixLiveSeconds.textContent = String(Math.floor(now.getTime() / 1000));
    if (unixLiveMillis) unixLiveMillis.textContent = String(now.getTime());
  }

  setActiveMode(activeMode);
  tickAllClocks();
  setInterval(tickAllClocks, 1000);
})();
