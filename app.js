let map;
let markersLayer;
let itineraryData = null;

async function loadData() {
  const res = await fetch("data/itinerary.json");
  itineraryData = await res.json();
}

function initMap() {
  map = L.map("map").setView([56.5, -4.0], 6);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
}

function populateDaySelect() {
  const select = document.getElementById("day-select");
  itineraryData.days.forEach((day) => {
    const opt = document.createElement("option");
    opt.value = day.id;
    opt.textContent = `Giorno ${day.id} – ${day.title}`;
    select.appendChild(opt);
  });
}

function getActiveTags() {
  const checkboxes = document.querySelectorAll(".tag-filter");
  const active = [];
  checkboxes.forEach((cb) => {
    if (cb.checked) active.push(cb.value);
  });
  return active;
}

function renderDay(dayId) {
  const maxDrive = parseInt(
    document.getElementById("max-drive").value,
    10
  );
  const activeTags = getActiveTags();

  let daysToShow = itineraryData.days;

  if (dayId !== "all") {
    daysToShow = daysToShow.filter((d) => String(d.id) === String(dayId));
  }

  daysToShow = daysToShow.filter((d) => d.driving_km <= maxDrive || d.driving_km === 0);

  markersLayer.clearLayers();

  const activitiesList = document.getElementById("activities-list");
  activitiesList.innerHTML = "";

  const bounds = [];

  daysToShow.forEach((day) => {
    const dayTitle = document.getElementById("day-title");
    const dayMeta = document.getElementById("day-meta");

    dayTitle.textContent = `Giorno ${day.id} – ${day.title}`;
    dayMeta.textContent = `Base: ${day.base} | Guida: ${day.driving_km} km (~${day.driving_hours} h)`;

    day.activities.forEach((act) => {
      const actHasTag =
        act.tags && act.tags.some((t) => activeTags.includes(t));
      if (!actHasTag) return;

      const marker = L.marker([act.lat, act.lng]).bindPopup(
        `<strong>${act.name}</strong><br>${act.type}<br>${day.date}`
      );
      marker.addTo(markersLayer);
      bounds.push([act.lat, act.lng]);

      const li = document.createElement("li");
      li.textContent = `${act.name} (${act.type}) – ${act.duration_hours} h`;
      activitiesList.appendChild(li);
    });
  });

  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [40, 40] });
  }
}

function initControls() {
  const daySelect = document.getElementById("day-select");
  daySelect.addEventListener("change", () => {
    renderDay(daySelect.value);
  });

  const maxDriveRange = document.getElementById("max-drive");
  const maxDriveValue = document.getElementById("max-drive-value");
  maxDriveRange.addEventListener("input", () => {
    maxDriveValue.textContent = `${maxDriveRange.value} km`;
    renderDay(daySelect.value);
  });

  document.querySelectorAll(".tag-filter").forEach((cb) => {
    cb.addEventListener("change", () => {
      renderDay(daySelect.value);
    });
  });
}

window.addEventListener("DOMContentLoaded", async () => {
  await loadData();
  initMap();
  populateDaySelect();
  initControls();
  renderDay("all");
});