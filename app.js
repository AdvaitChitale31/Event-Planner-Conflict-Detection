const hardcodedEvents = [
  {
    id: "evt-101",
    title: "Kickoff Workshop",
    date: "2026-05-14",
    startTime: "09:00",
    endTime: "10:30",
    location: "Hall A",
    source: "Hardcoded",
  },
  {
    id: "evt-102",
    title: "Brand Review Session",
    date: "2026-05-14",
    startTime: "09:45",
    endTime: "11:15",
    location: "Studio Room",
    source: "Hardcoded",
  },
  {
    id: "evt-103",
    title: "Venue Walkthrough",
    date: "2026-05-14",
    startTime: "11:30",
    endTime: "13:00",
    location: "Grand Atrium",
    source: "Hardcoded",
  },
  {
    id: "evt-104",
    title: "Sponsor Lunch Brief",
    date: "2026-05-14",
    startTime: "12:15",
    endTime: "13:30",
    location: "Skyline Cafe",
    source: "Hardcoded",
  },
  {
    id: "evt-105",
    title: "Speaker Rehearsal",
    date: "2026-05-15",
    startTime: "10:00",
    endTime: "12:00",
    location: "Main Stage",
    source: "Hardcoded",
  },
  {
    id: "evt-106",
    title: "Catering Tasting",
    date: "2026-05-15",
    startTime: "11:00",
    endTime: "12:30",
    location: "Riverside Kitchen",
    source: "Hardcoded",
  },
  {
    id: "evt-107",
    title: "Volunteer Briefing",
    date: "2026-05-15",
    startTime: "15:00",
    endTime: "16:00",
    location: "North Wing",
    source: "Hardcoded",
  },
  {
    id: "evt-108",
    title: "Afterparty Sound Check",
    date: "2026-05-15",
    startTime: "15:30",
    endTime: "17:00",
    location: "Terrace Deck",
    source: "Hardcoded",
  },
];

const state = {
  rawEvents: [...hardcodedEvents],
  events: [],
  filterDate: "",
  sortBy: "start",
  flashMessage: "",
  flashTone: "success",
};

const app = document.getElementById("app");
const HOUR = 60;
const DAY_START = 7 * HOUR;
const DAY_END = 21 * HOUR;

syncEvents();
window.addEventListener("hashchange", render);
app.addEventListener("change", handleAppChange);
app.addEventListener("click", handleAppClick);
app.addEventListener("submit", handleAppSubmit);

if (!window.location.hash) {
  window.location.hash = "#/events";
} else {
  render();
}

function syncEvents() {
  state.events = buildConflictGraph(state.rawEvents);
}

function buildConflictGraph(events) {
  const prepared = events.map((event) => ({
    ...event,
    startMinutes: timeToMinutes(event.startTime),
    endMinutes: timeToMinutes(event.endTime),
    durationMinutes: timeToMinutes(event.endTime) - timeToMinutes(event.startTime),
    conflicts: [],
  }));

  for (let index = 0; index < prepared.length; index += 1) {
    for (let compareIndex = index + 1; compareIndex < prepared.length; compareIndex += 1) {
      if (eventsOverlap(prepared[index], prepared[compareIndex])) {
        prepared[index].conflicts.push(prepared[compareIndex].id);
        prepared[compareIndex].conflicts.push(prepared[index].id);
      }
    }
  }

  const lookup = new Map(prepared.map((event) => [event.id, event]));

  return prepared.map((event) => ({
    ...event,
    conflictCount: event.conflicts.length,
    conflictTitles: event.conflicts.map((id) => lookup.get(id)?.title).filter(Boolean),
  }));
}

function eventsOverlap(first, second) {
  if (first.date !== second.date) {
    return false;
  }

  return first.startMinutes < second.endMinutes && second.startMinutes < first.endMinutes;
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function formatDayLabel(value) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(`2026-01-01T${value}:00`));
}

function formatMinutesLabel(totalMinutes) {
  const normalizedHours = Math.floor(totalMinutes / HOUR) % 24;
  const minutes = totalMinutes % HOUR;
  const meridiem = normalizedHours >= 12 ? "PM" : "AM";
  const displayHour = normalizedHours % 12 || 12;
  return `${displayHour}:${String(minutes).padStart(2, "0")} ${meridiem}`;
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  if (hours && remainder) {
    return `${hours}h ${remainder}m`;
  }

  if (hours) {
    return `${hours}h`;
  }

  return `${remainder}m`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "");

  if (!hash || hash === "events") {
    return { name: "events" };
  }

  if (hash === "add") {
    return { name: "add" };
  }

  if (hash.startsWith("event/")) {
    return { name: "detail", id: hash.split("/")[1] };
  }

  return { name: "events" };
}

function getVisibleEvents() {
  const filtered = state.filterDate
    ? state.events.filter((event) => event.date === state.filterDate)
    : [...state.events];

  const sorted = filtered.sort((left, right) => {
    if (left.date !== right.date) {
      return left.date.localeCompare(right.date);
    }

    if (state.sortBy === "duration") {
      if (right.durationMinutes !== left.durationMinutes) {
        return right.durationMinutes - left.durationMinutes;
      }

      return left.startMinutes - right.startMinutes;
    }

    return left.startMinutes - right.startMinutes;
  });

  return sorted;
}

function getConflictEventList(event) {
  return event.conflicts
    .map((id) => state.events.find((item) => item.id === id))
    .filter(Boolean)
    .sort((left, right) => left.startMinutes - right.startMinutes);
}

function getTimelineDate(visibleEvents) {
  if (state.filterDate) {
    return state.filterDate;
  }

  if (visibleEvents.length) {
    return visibleEvents[0].date;
  }

  return "";
}

function updateNav(route) {
  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    const isActive =
      (route.name === "events" && href === "#/events") ||
      (route.name === "add" && href === "#/add");

    link.classList.toggle("is-active", isActive);
  });
}

function render() {
  const route = getRoute();
  updateNav(route);

  if (route.name === "add") {
    app.innerHTML = renderAddView();
    return;
  }

  if (route.name === "detail") {
    app.innerHTML = renderDetailView(route.id);
    return;
  }

  app.innerHTML = renderEventsView();
}

function renderBanner() {
  if (!state.flashMessage) {
    return "";
  }

  return `
    <div class="banner banner-${state.flashTone}">
      <p>${escapeHtml(state.flashMessage)}</p>
      <button class="banner-dismiss" type="button" data-action="dismiss-banner" aria-label="Dismiss message">
        ×
      </button>
    </div>
  `;
}

function renderEventsView() {
  const visibleEvents = getVisibleEvents();
  const timelineDate = getTimelineDate(visibleEvents);
  const timelineEvents = visibleEvents.filter((event) => event.date === timelineDate);

  return `
    <section class="view">
      <div class="panel">
        <div class="panel-inner">
          ${renderBanner()}
          <div class="stats-grid">
            ${renderStatCard("Total events", String(state.events.length), `${visibleEvents.length} in the active view`)}
            ${renderStatCard(
              "Flagged conflicts",
              String(state.events.filter((event) => event.conflictCount > 0).length),
              "Every overlap is rechecked after each add"
            )}
            ${renderStatCard("Focus day", timelineDate ? formatDayLabel(timelineDate) : "None", timelineDate ? "Timeline shown on the right" : "Add or reveal events to visualize them")}
          </div>
        </div>
      </div>

      <div class="main-grid">
        <section class="panel">
          <div class="panel-inner">
            <div class="section-header">
              <div>
                <h2>Event List</h2>
                <p class="section-copy">Filter by date, switch sorting, and click any event to open its full conflict profile.</p>
              </div>
              <a class="button" href="#/add">Add New Event</a>
            </div>

            <div class="controls-grid">
              <div class="field">
                <label for="filter-date">Filter by date</label>
                <input id="filter-date" type="date" value="${escapeHtml(state.filterDate)}" />
              </div>
              <div class="field">
                <label for="sort-by">Sort events by</label>
                <select id="sort-by">
                  <option value="start" ${state.sortBy === "start" ? "selected" : ""}>Start time</option>
                  <option value="duration" ${state.sortBy === "duration" ? "selected" : ""}>Duration</option>
                </select>
              </div>
              <div class="field">
                <label>&nbsp;</label>
                <button type="button" class="ghost-button" data-action="clear-filter">Clear date filter</button>
              </div>
            </div>

            ${
              visibleEvents.length
                ? `<div class="event-list">${visibleEvents.map(renderEventCard).join("")}</div>`
                : `
                  <div class="empty-state">
                    <h3>No events match this filter.</h3>
                    <p>Try clearing the date filter or add a new event from the form to continue testing overlap detection.</p>
                  </div>
                `
            }
          </div>
        </section>

        <aside class="panel">
          <div class="panel-inner timeline-card">
            <div class="row-header">
              <div>
                <h2>Day Timeline</h2>
                <p>${timelineDate ? `Visualizing ${escapeHtml(formatDate(timelineDate))}` : "Select a date or reveal events to display the timeline."}</p>
              </div>
              ${
                timelineDate
                  ? `<span class="badge ${timelineEvents.some((event) => event.conflictCount > 0) ? "badge-danger" : "badge"}">${timelineEvents.length} events</span>`
                  : ""
              }
            </div>
            ${timelineDate ? renderTimeline(timelineEvents) : renderEmptyTimeline()}
          </div>
        </aside>
      </div>
    </section>
  `;
}

function renderStatCard(label, value, helper) {
  return `
    <article class="stat-card">
      <p class="stat-label">${escapeHtml(label)}</p>
      <h3 class="stat-value">${escapeHtml(value)}</h3>
      <p class="stat-helper">${escapeHtml(helper)}</p>
    </article>
  `;
}

function renderEventCard(event) {
  const meter = getMeterStyle(event.startMinutes, event.endMinutes);
  const locationText = event.location || "Location not provided";
  const conflictSummary =
    event.conflictCount > 0
      ? `Overlaps with ${event.conflictTitles.join(", ")}`
      : "Fits cleanly into the current schedule";
  const statusMarkup =
    event.conflictCount > 0
      ? `<span class="badge badge-danger">${event.conflictCount} conflict${event.conflictCount > 1 ? "s" : ""}</span>`
      : `<span class="badge">No conflict</span>`;

  return `
    <article class="event-card ${event.conflictCount > 0 ? "is-conflict" : ""}">
      <a class="card-link" href="#/event/${escapeHtml(event.id)}">
        <div class="card-topline">
          <div>
            <h3>${escapeHtml(event.title)}</h3>
            <div class="meta-row">
              <span>${escapeHtml(formatDate(event.date))}</span>
              <span>${escapeHtml(formatTime(event.startTime))} - ${escapeHtml(formatTime(event.endTime))}</span>
              <span>${escapeHtml(locationText)}</span>
            </div>
          </div>
          ${statusMarkup}
        </div>
        <div class="meter" aria-hidden="true">
          <span class="meter-bar" style="${meter}"></span>
        </div>
        <div class="meta-row">
          <span>${escapeHtml(formatDuration(event.durationMinutes))}</span>
          <span>${escapeHtml(event.source)}</span>
          <span class="${event.conflictCount > 0 ? "conflict-text" : "safe-text"}">${escapeHtml(conflictSummary)}</span>
        </div>
      </a>
    </article>
  `;
}

function renderTimeline(dayEvents) {
  if (!dayEvents.length) {
    return renderEmptyTimeline();
  }

  const bounds = getTimelineBounds(dayEvents);
  const hours = buildTimelineHours(bounds.start, bounds.end);
  const lanes = assignTimelineLanes(dayEvents);

  return `
    <div class="mini-stats">
      ${renderStatCard("Events on this day", String(dayEvents.length), "Hardcoded and user-added items appear together")}
      ${renderStatCard(
        "Conflict-heavy items",
        String(dayEvents.filter((event) => event.conflictCount > 0).length),
        "Blocks turn warm when the overlap rule is true"
      )}
    </div>
    <div class="timeline-shell">
      <div class="timeline-hours">
        ${hours.map((hour) => `<span>${escapeHtml(hour)}</span>`).join("")}
      </div>
      <div class="timeline-grid" style="--time-slots:${Math.max(1, (bounds.end - bounds.start) / HOUR)};">
        ${lanes
          .map((event) => {
            const top = ((event.startMinutes - bounds.start) / bounds.range) * 100;
            const height = Math.max((event.durationMinutes / bounds.range) * 100, 9);
            const width = 100 / event.totalLanes;
            const left = event.lane * width;
            return `
              <a
                class="timeline-event ${event.conflictCount > 0 ? "is-conflict" : ""}"
                href="#/event/${escapeHtml(event.id)}"
                style="top:${top}%;height:${height}%;left:calc(${left}% + 0.35rem);width:calc(${width}% - 0.7rem);"
              >
                <strong>${escapeHtml(event.title)}</strong>
                <span>${escapeHtml(formatTime(event.startTime))} - ${escapeHtml(formatTime(event.endTime))}</span>
              </a>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderEmptyTimeline() {
  return `
    <div class="empty-state">
      <h3>No timeline to display yet.</h3>
      <p>Once a date has events in view, the visual schedule appears here and highlights conflicts automatically.</p>
    </div>
  `;
}

function getTimelineBounds(events) {
  const earliest = Math.min(...events.map((event) => event.startMinutes), DAY_START);
  const latest = Math.max(...events.map((event) => event.endMinutes), DAY_END);
  const start = Math.max(0, Math.floor((earliest - HOUR) / HOUR) * HOUR);
  const end = Math.min(24 * HOUR, Math.ceil((latest + HOUR) / HOUR) * HOUR);

  return {
    start,
    end,
    range: end - start || HOUR,
  };
}

function buildTimelineHours(start, end) {
  const hours = [];
  for (let current = start; current <= end; current += 2 * HOUR) {
    hours.push(formatMinutesLabel(current));
  }
  return hours;
}

function assignTimelineLanes(events) {
  const sorted = [...events].sort((left, right) => left.startMinutes - right.startMinutes);
  const laneEnds = [];
  let totalLanes = 1;

  const assigned = sorted.map((event) => {
    let lane = laneEnds.findIndex((value) => value <= event.startMinutes);

    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(event.endMinutes);
    } else {
      laneEnds[lane] = event.endMinutes;
    }

    totalLanes = Math.max(totalLanes, laneEnds.length);

    return {
      ...event,
      lane,
    };
  });

  return assigned.map((event) => ({
    ...event,
    totalLanes,
  }));
}

function getMeterStyle(startMinutes, endMinutes) {
  const range = DAY_END - DAY_START;
  const left = ((startMinutes - DAY_START) / range) * 100;
  const width = ((endMinutes - startMinutes) / range) * 100;
  return `left:${Math.max(0, left)}%;width:${Math.max(width, 6)}%;`;
}

function renderAddView() {
  const upcoming = [...state.events]
    .sort((left, right) => {
      if (left.date !== right.date) {
        return left.date.localeCompare(right.date);
      }
      return left.startMinutes - right.startMinutes;
    })
    .slice(0, 4);

  return `
    <section class="view">
      <div class="form-layout">
        <section class="panel">
          <div class="panel-inner form-card">
            ${renderBanner()}
            <div>
              <h2>Add Event Form</h2>
              <p>Events are added temporarily in memory, then the overlap logic runs immediately against the full schedule.</p>
            </div>

            <form id="event-form" novalidate>
              <div class="form-grid">
                <div class="field-wide">
                  <label for="event-title">Event title</label>
                  <input id="event-title" name="title" type="text" placeholder="Conference keynote rehearsal" required />
                </div>

                <div class="field">
                  <label for="event-date">Date</label>
                  <input id="event-date" name="date" type="date" required />
                </div>

                <div class="field">
                  <label for="event-location">Location (optional)</label>
                  <input id="event-location" name="location" type="text" placeholder="Ballroom C" />
                </div>

                <div class="field">
                  <label for="event-start">Start time</label>
                  <input id="event-start" name="startTime" type="time" required />
                </div>

                <div class="field">
                  <label for="event-end">End time</label>
                  <input id="event-end" name="endTime" type="time" required />
                </div>
              </div>

              <div class="button-row">
                <button class="button" type="submit">Add and Check Conflicts</button>
                <a class="ghost-button" href="#/events">Back to Event List</a>
              </div>
              <p class="footnote">The event list starts with hardcoded data and only keeps added items for the current browser session.</p>
            </form>
          </div>
        </section>

        <aside class="panel">
          <div class="panel-inner">
            <div class="note-block">
              <h3>Conflict rule</h3>
              <p>The app flags an overlap whenever two events share a date and this expression evaluates to true.</p>
              <div class="formula">(Start1 &lt; End2) AND (Start2 &lt; End1)</div>
            </div>

            <div class="detail-card">
              <div class="row-header">
                <div>
                  <h2>Current Schedule Sample</h2>
                  <p>These are the next few events already in the hardcoded list.</p>
                </div>
              </div>
              <div class="day-list">
                ${upcoming
                  .map(
                    (event) => `
                      <div class="day-item">
                        <strong>${escapeHtml(event.title)}</strong>
                        <div class="detail-meta">
                          <span>${escapeHtml(formatDayLabel(event.date))}</span>
                          <span>${escapeHtml(formatTime(event.startTime))} - ${escapeHtml(formatTime(event.endTime))}</span>
                        </div>
                      </div>
                    `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  `;
}

function renderDetailView(eventId) {
  const event = state.events.find((item) => item.id === eventId);

  if (!event) {
    return `
      <section class="view">
        <div class="panel">
          <div class="panel-inner empty-state">
            <h2>Event not found</h2>
            <p>The selected event is no longer available in the current in-memory list.</p>
            <a class="route-link" href="#/events">Return to the event list</a>
          </div>
        </div>
      </section>
    `;
  }

  const conflicts = getConflictEventList(event);
  const sameDayEvents = state.events
    .filter((item) => item.date === event.date && item.id !== event.id)
    .sort((left, right) => left.startMinutes - right.startMinutes);

  return `
    <section class="view">
      <div class="detail-grid">
        <section class="panel">
          <div class="panel-inner detail-card">
            ${renderBanner()}
            <div class="detail-highlight ${event.conflictCount > 0 ? "is-conflict" : ""}">
              <div class="row-header">
                <div>
                  <h2>${escapeHtml(event.title)}</h2>
                  <p>${escapeHtml(formatDate(event.date))}</p>
                </div>
                <span class="pill ${event.conflictCount > 0 ? "badge-danger" : "badge"}">
                  ${event.conflictCount > 0 ? `${event.conflictCount} conflict${event.conflictCount > 1 ? "s" : ""}` : "No conflict"}
                </span>
              </div>
              <div class="detail-meta">
                <span>${escapeHtml(formatTime(event.startTime))} - ${escapeHtml(formatTime(event.endTime))}</span>
                <span>${escapeHtml(formatDuration(event.durationMinutes))}</span>
                <span>${escapeHtml(event.location || "Location not provided")}</span>
                <span>${escapeHtml(event.source)}</span>
              </div>
              <p>
                ${
                  event.conflictCount > 0
                    ? `This event overlaps with ${event.conflictCount} other event${event.conflictCount > 1 ? "s" : ""} on the same day.`
                    : "This event currently fits into the schedule without overlapping another event."
                }
              </p>
            </div>

            <div>
              <h3>Conflict status</h3>
              ${
                conflicts.length
                  ? `
                    <div class="conflict-list">
                      ${conflicts
                        .map(
                          (item) => `
                            <a class="conflict-item" href="#/event/${escapeHtml(item.id)}">
                              <strong>${escapeHtml(item.title)}</strong>
                              <span>${escapeHtml(formatTime(item.startTime))} - ${escapeHtml(formatTime(item.endTime))}</span>
                              <span>${escapeHtml(item.location || "Location not provided")}</span>
                            </a>
                          `
                        )
                        .join("")}
                    </div>
                  `
                  : `
                    <div class="empty-state">
                      <h3>No overlapping events.</h3>
                      <p>The current schedule leaves this time slot open and conflict-free.</p>
                    </div>
                  `
              }
            </div>

            <div class="button-row">
              <a class="button" href="#/events">Back to Event List</a>
              <a class="ghost-button" href="#/add">Add Another Event</a>
            </div>
          </div>
        </section>

        <aside class="panel">
          <div class="panel-inner detail-card">
            <div class="note-block">
              <h3>Overlap logic</h3>
              <p>Only events on the same date are compared, and all matches are stored so one event can conflict with multiple others.</p>
              <div class="formula">(Start1 &lt; End2) AND (Start2 &lt; End1)</div>
            </div>

            <div>
              <h2>Other events on this date</h2>
              <p>Use these to trace the full context around the selected event.</p>
            </div>

            ${
              sameDayEvents.length
                ? `
                  <div class="day-list">
                    ${sameDayEvents
                      .map(
                        (item) => `
                          <a class="day-item" href="#/event/${escapeHtml(item.id)}">
                            <strong>${escapeHtml(item.title)}</strong>
                            <div class="detail-meta">
                              <span>${escapeHtml(formatTime(item.startTime))} - ${escapeHtml(formatTime(item.endTime))}</span>
                              <span>${item.conflictCount > 0 ? `${item.conflictCount} conflict${item.conflictCount > 1 ? "s" : ""}` : "No conflict"}</span>
                            </div>
                          </a>
                        `
                      )
                      .join("")}
                  </div>
                `
                : `
                  <div class="empty-state">
                    <h3>No same-day neighbors.</h3>
                    <p>This is the only event stored for that date right now.</p>
                  </div>
                `
            }
          </div>
        </aside>
      </div>
    </section>
  `;
}

function handleAppChange(event) {
  if (event.target.id === "filter-date") {
    state.filterDate = event.target.value;
    render();
  }

  if (event.target.id === "sort-by") {
    state.sortBy = event.target.value;
    render();
  }
}

function handleAppClick(event) {
  const target = event.target.closest("[data-action]");
  if (!target) {
    return;
  }

  const action = target.dataset.action;

  if (action === "clear-filter") {
    state.filterDate = "";
    render();
  }

  if (action === "dismiss-banner") {
    state.flashMessage = "";
    render();
  }
}

function handleAppSubmit(event) {
  if (event.target.id !== "event-form") {
    return;
  }

  event.preventDefault();

  const formData = new FormData(event.target);
  const title = String(formData.get("title") || "").trim();
  const date = String(formData.get("date") || "").trim();
  const startTime = String(formData.get("startTime") || "").trim();
  const endTime = String(formData.get("endTime") || "").trim();
  const location = String(formData.get("location") || "").trim();

  if (!title || !date || !startTime || !endTime) {
    state.flashTone = "danger";
    state.flashMessage = "Please complete the title, date, start time, and end time fields before submitting.";
    render();
    return;
  }

  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    state.flashTone = "danger";
    state.flashMessage = "End time must be later than start time so the event duration stays valid.";
    render();
    return;
  }

  const newEvent = {
    id: `evt-${Date.now()}`,
    title,
    date,
    startTime,
    endTime,
    location,
    source: "Added from UI",
  };

  state.rawEvents = [...state.rawEvents, newEvent];
  syncEvents();

  const enrichedEvent = state.events.find((item) => item.id === newEvent.id);
  state.filterDate = date;
  state.flashTone = enrichedEvent.conflictCount > 0 ? "danger" : "success";
  state.flashMessage =
    enrichedEvent.conflictCount > 0
      ? `${title} was added and now conflicts with ${enrichedEvent.conflictCount} event${enrichedEvent.conflictCount > 1 ? "s" : ""}.`
      : `${title} was added with no conflicts on ${formatDate(date)}.`;

  window.location.hash = `#/event/${newEvent.id}`;
}