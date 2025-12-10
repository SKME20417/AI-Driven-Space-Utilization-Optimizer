// ---------- Sample CSV (same structure as downloadable file) ----------
const SAMPLE_CSV = `space_id,space_name,space_type,floor,zone,capacity,timestamp,occupancy,temperature_c,co2_ppm
S1,Meeting Room A,Meeting Room,3,West,10,2025-12-01T09:00:00,2,22.4,480
S2,Meeting Room B,Meeting Room,3,East,8,2025-12-01T09:00:00,2,22.5,480
S3,Open Workspace 1,Open Office,4,North,40,2025-12-01T09:00:00,12,22.6,630
S4,Open Workspace 2,Open Office,4,South,35,2025-12-01T09:00:00,10,22.6,600
S5,Cafeteria,Cafeteria,2,Central,60,2025-12-01T09:00:00,6,22.2,540
S6,Training Room,Training,5,East,25,2025-12-01T09:00:00,3,22.2,495
S1,Meeting Room A,Meeting Room,3,West,10,2025-12-01T10:00:00,9,23.8,585
S2,Meeting Room B,Meeting Room,3,East,8,2025-12-01T10:00:00,7,23.8,555
S3,Open Workspace 1,Open Office,4,North,40,2025-12-01T10:00:00,28,23.4,870
S4,Open Workspace 2,Open Office,4,South,35,2025-12-01T10:00:00,24,23.4,810
S5,Cafeteria,Cafeteria,2,Central,60,2025-12-01T10:00:00,8,22.7,570
S6,Training Room,Training,5,East,25,2025-12-01T10:00:00,15,23.8,675
S1,Meeting Room A,Meeting Room,3,West,10,2025-12-01T11:00:00,9,23.8,585
S2,Meeting Room B,Meeting Room,3,East,8,2025-12-01T11:00:00,7,23.8,555
S3,Open Workspace 1,Open Office,4,North,40,2025-12-01T11:00:00,30,23.5,900
S4,Open Workspace 2,Open Office,4,South,35,2025-12-01T11:00:00,26,23.5,840
S5,Cafeteria,Cafeteria,2,Central,60,2025-12-01T11:00:00,40,23.3,1050
S6,Training Room,Training,5,East,25,2025-12-01T11:00:00,16,23.8,690
S1,Meeting Room A,Meeting Room,3,West,10,2025-12-01T12:00:00,9,23.8,585
S2,Meeting Room B,Meeting Room,3,East,8,2025-12-01T12:00:00,7,23.8,555
S3,Open Workspace 1,Open Office,4,North,40,2025-12-01T12:00:00,30,23.5,900
S4,Open Workspace 2,Open Office,4,South,35,2025-12-01T12:00:00,26,23.5,840
S5,Cafeteria,Cafeteria,2,Central,60,2025-12-01T12:00:00,45,23.5,1125
S6,Training Room,Training,5,East,25,2025-12-01T12:00:00,16,23.8,690
S1,Meeting Room A,Meeting Room,3,West,10,2025-12-01T13:00:00,9,23.8,585
S2,Meeting Room B,Meeting Room,3,East,8,2025-12-01T13:00:00,7,23.8,555
S3,Open Workspace 1,Open Office,4,North,40,2025-12-01T13:00:00,28,23.4,870
S4,Open Workspace 2,Open Office,4,South,35,2025-12-01T13:00:00,24,23.4,810
S5,Cafeteria,Cafeteria,2,Central,60,2025-12-01T13:00:00,42,23.4,1110
S6,Training Room,Training,5,East,25,2025-12-01T13:00:00,15,23.8,675
S1,Meeting Room A,Meeting Room,3,West,10,2025-12-01T14:00:00,2,22.4,480
S2,Meeting Room B,Meeting Room,3,East,8,2025-12-01T14:00:00,2,22.5,480
S3,Open Workspace 1,Open Office,4,North,40,2025-12-01T14:00:00,12,22.6,630
S4,Open Workspace 2,Open Office,4,South,35,2025-12-01T14:00:00,10,22.6,600
S5,Cafeteria,Cafeteria,2,Central,60,2025-12-01T14:00:00,6,22.2,540
S6,Training Room,Training,5,East,25,2025-12-01T14:00:00,3,22.2,495`;

// ---------- State ----------
let facilityData = [];
let uploadedFileText = "";
let spaceUtilChart = null;
let hourlyTrendChart = null;

// ---------- CSV Parsing ----------
function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length <= 1) return [];

  const headers = lines[0].split(",").map(h => h.trim());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = line.split(",").map(c => c.trim());
    const row = {};

    headers.forEach((header, index) => {
      row[header] = cols[index];
    });

    // Type casting
    if ("capacity" in row) row.capacity = Number(row.capacity);
    if ("occupancy" in row) row.occupancy = Number(row.occupancy);
    if ("temperature_c" in row) row.temperature_c = Number(row.temperature_c);
    if ("co2_ppm" in row) row.co2_ppm = Number(row.co2_ppm);

    if ("timestamp" in row) {
      const dt = new Date(row.timestamp);
      row.timestamp = isNaN(dt.getTime()) ? null : dt;
    }

    rows.push(row);
  }

  return rows;
}

// ---------- Analytics / "AI" layer ----------
function computeMetrics(data) {
  if (!data.length) {
    return null;
  }

  let totalOcc = 0;
  let totalCap = 0;
  let recordsWithCap = 0;
  let totalOccCount = 0;
  let zeroOccCount = 0;

  const spaceMap = new Map(); // space_id -> {name, sumUtil, count}

  data.forEach(row => {
    const cap = row.capacity || 0;
    const occ = row.occupancy || 0;

    if (cap > 0) {
      totalOcc += occ;
      totalCap += cap;
      recordsWithCap += 1;
      totalOccCount += occ;

      const util = occ / cap;
      const sid = row.space_id || row.space_name || "Unknown";

      if (!spaceMap.has(sid)) {
        spaceMap.set(sid, {
          name: row.space_name || sid,
          sumUtil: 0,
          count: 0
        });
      }
      const entry = spaceMap.get(sid);
      entry.sumUtil += util;
      entry.count += 1;
    }

    if (occ === 0) {
      zeroOccCount += 1;
    }
  });

  const overallUtil = totalCap > 0 ? (totalOcc / totalCap) * 100 : 0;
  const avgOccupancy = recordsWithCap > 0 ? totalOcc / recordsWithCap : 0;
  const energyIdlePct = data.length > 0 ? (zeroOccCount / data.length) * 100 : 0;

  let underutilized = 0;
  let overcrowded = 0;
  const spaceUtilization = [];

  for (const [sid, entry] of spaceMap.entries()) {
    const avgUtil = entry.count > 0 ? entry.sumUtil / entry.count : 0;
    spaceUtilization.push({
      spaceId: sid,
      spaceName: entry.name,
      utilizationPct: avgUtil * 100
    });

    if (avgUtil < 0.3) underutilized += 1;
    if (avgUtil > 0.9) overcrowded += 1;
  }

  // Hourly pattern (across all spaces)
  const hourlyMap = new Map(); // hour -> {sumUtil, count}
  data.forEach(row => {
    if (!row.timestamp || !row.capacity || row.capacity === 0) return;
    const hour = row.timestamp.getHours();
    const util = (row.occupancy || 0) / row.capacity;
    if (!hourlyMap.has(hour)) {
      hourlyMap.set(hour, { sumUtil: 0, count: 0 });
    }
    const entry = hourlyMap.get(hour);
    entry.sumUtil += util;
    entry.count += 1;
  });

  const hourlyUtilization = [];
  for (const [hour, entry] of hourlyMap.entries()) {
    const avgUtil = entry.count > 0 ? (entry.sumUtil / entry.count) * 100 : 0;
    hourlyUtilization.push({ hour, utilizationPct: avgUtil });
  }
  hourlyUtilization.sort((a, b) => a.hour - b.hour);

  return {
    overallUtilization: overallUtil,
    avgOccupancy,
    underutilizedCount: underutilized,
    overcrowdedCount: overcrowded,
    energyIdlePct,
    spaceUtilization,
    hourlyUtilization
  };
}

// ---------- AI-style insight generation ----------
function generateInsights(metrics) {
  if (!metrics) {
    return `<p class="placeholder">No data loaded. Please upload a CSV or load the sample dataset.</p>`;
  }

  const {
    overallUtilization,
    energyIdlePct,
    spaceUtilization,
    hourlyUtilization,
    overcrowdedCount
  } = metrics;

  // Underutilized spaces (bottom 3)
  const sortedSpaces = [...spaceUtilization].sort(
    (a, b) => a.utilizationPct - b.utilizationPct
  );
  const underUsed = sortedSpaces.filter(s => s.utilizationPct < 40).slice(0, 3);

  // Overcrowded spaces (top 3)
  const overUsed = [...spaceUtilization]
    .filter(s => s.utilizationPct > 80)
    .sort((a, b) => b.utilizationPct - a.utilizationPct)
    .slice(0, 3);

  // Peak hours
  const peakHours = [...hourlyUtilization]
    .sort((a, b) => b.utilizationPct - a.utilizationPct)
    .slice(0, 3);

  const formatHour = h => `${String(h).padStart(2, "0")}:00`;

  // Build HTML
  let html = "";

  // Utilization overview
  html += `<div class="insight-category">
    <h4>Utilization & Space Optimization</h4>
    <ul>
      <li>Overall space utilization is <strong>${overallUtilization.toFixed(
        1
      )}%</strong>. This can guide long-term leasing, consolidation and expansion decisions.</li>`;

  if (underUsed.length) {
    const names = underUsed
      .map(
        s => `${s.spaceName} (${s.utilizationPct.toFixed(1)}% avg use)`
      )
      .join("; ");
    html += `<li>The following spaces appear <strong>underutilized</strong> and are candidates for repurposing, redesign or conversion into collaboration zones: ${names}.</li>`;
  } else {
    html += `<li>No spaces are clearly underutilized based on the current dataset.</li>`;
  }

  if (overUsed.length) {
    const names = overUsed
      .map(
        s => `${s.spaceName} (${s.utilizationPct.toFixed(1)}% avg use)`
      )
      .join("; ");
    html += `<li>The following spaces are frequently <strong>overcrowded</strong>, suggesting a need for additional capacity, split sessions or alternative locations: ${names}.</li>`;
  }
  html += `</ul></div>`;

  // Smart scheduling & crowd control
  html += `<div class="insight-category">
    <h4>Smart Scheduling & Crowd Control</h4>
    <ul>`;

  if (peakHours.length) {
    const peakText = peakHours
      .map(
        h =>
          `${formatHour(h.hour)} (${h.utilizationPct.toFixed(1)}% utilization)`
      )
      .join("; ");
    html += `<li>Peak utilization windows are around <strong>${peakText}</strong>. Meeting room and shared-space bookings should prioritize off-peak times to avoid congestion and queuing.</li>`;
  } else {
    html += `<li>Not enough temporal variation to identify clear peak hours.</li>`;
  }

  html += `<li>Integrating this engine with calendar systems (Outlook, Teams, desk booking tools) would allow AI to suggest optimal booking slots and auto-resolve clashes.</li>`;
  html += `</ul></div>`;

  // Energy & cleaning optimization
  html += `<div class="insight-category">
    <h4>Energy & Cleaning Optimization</h4>
    <ul>
      <li>Estimated "idle energy window" (time with zero occupancy) is <strong>${energyIdlePct.toFixed(
        1
      )}%</strong> of observed slots. HVAC and lighting rules can be aligned to these windows to reduce wastage without impacting comfort.</li>
      <li>Cleaning and maintenance can be prioritized for high-intensity zones (frequently used spaces) rather than fixed daily schedules, improving efficiency and reducing unnecessary labour cost.</li>
    </ul>
  </div>`;

  // Emergency response & safety
  html += `<div class="insight-category">
    <h4>Emergency Response & Safety</h4>
    <ul>`;

  if (peakHours.length) {
    const busiest = peakHours[0];
    html += `<li>During the busiest period (around <strong>${formatHour(
      busiest.hour
    )}</strong> with ~${busiest.utilizationPct.toFixed(
      1
    )}% utilization), evacuation plans should assume maximum crowding in core spaces and ensure sufficient exit capacity and signage.</li>`;
  } else {
    html += `<li>Based on the current data, emergency planning can assume relatively uniform usage across the day. Additional data will sharpen peak crowd estimates.</li>`;
  }

  if (overcrowdedCount > 0) {
    html += `<li><strong>${overcrowdedCount}</strong> spaces are frequently close to or above target capacity. These should be treated as high-priority nodes for evacuation route optimisation and real-time crowd monitoring (via sensors or computer vision).</li>`;
  } else {
    html += `<li>No spaces are consistently overcrowded; current layouts offer reasonable safety margins, but evacuation routes should still be validated via drills.</li>`;
  }

  html += `<li>By combining this occupancy engine with live feeds (badge swipes, IoT sensors, computer vision), EXL or clients can generate dynamic evacuation guidance, simulate drills, and support compliance reporting.</li>`;
  html += `</ul>
  </div>`;

  // Future / scenario planning
  html += `<div class="insight-category">
    <h4>Scenario Planning & Forecasting</h4>
    <ul>
      <li>This prototype can be extended with forecasting models (e.g., time-series models or ML regressors) to simulate the impact of hybrid work patterns, headcount changes, or seasonal demand on space requirements.</li>
      <li>By integrating badge data, IoT sensors, computer vision, and booking data, EXL and its clients can turn static floor plans into adaptive, self-optimizing environments that continuously learn from real usage.</li>
    </ul>
  </div>`;

  return html;
}

// ---------- Charts ----------
function renderSpaceUtilChart(ctx, spaceUtilization) {
  if (spaceUtilChart) {
    spaceUtilChart.destroy();
  }
  const labels = spaceUtilization.map(s => s.spaceName);
  const data = spaceUtilization.map(s => s.utilizationPct.toFixed(1));

  spaceUtilChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Average Utilization (%)",
          data
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: context => `${context.parsed.y}%`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 110,
          ticks: {
            callback: value => `${value}%`
          }
        }
      }
    }
  });
}

function renderHourlyTrendChart(ctx, hourlyUtilization) {
  if (hourlyTrendChart) {
    hourlyTrendChart.destroy();
  }
  const labels = hourlyUtilization.map(h => `${String(h.hour).padStart(2, "0")}:00`);
  const data = hourlyUtilization.map(h => h.utilizationPct.toFixed(1));

  hourlyTrendChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Utilization (%)",
          data,
          tension: 0.35,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: context => `${context.parsed.y}%`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 110,
          ticks: {
            callback: value => `${value}%`
          }
        }
      }
    }
  });
}

// ---------- UI update ----------
function updateDashboard(data) {
  const metrics = computeMetrics(data);

  // KPIs
  const utilEl = document.getElementById("kpi-utilization");
  const avgOccEl = document.getElementById("kpi-avg-occupancy");
  const underEl = document.getElementById("kpi-underutilized");
  const overEl = document.getElementById("kpi-overcrowded");
  const energyEl = document.getElementById("kpi-energy-waste");

  if (!metrics) {
    utilEl.textContent = "--";
    avgOccEl.textContent = "--";
    underEl.textContent = "--";
    overEl.textContent = "--";
    energyEl.textContent = "--";
    document.getElementById("insights-container").innerHTML =
      `<p class="placeholder">No data loaded. Please upload a CSV or load the sample dataset.</p>`;
    return;
  }

  utilEl.textContent = `${metrics.overallUtilization.toFixed(1)}%`;
  avgOccEl.textContent = metrics.avgOccupancy.toFixed(1);
  underEl.textContent = metrics.underutilizedCount;
  overEl.textContent = metrics.overcrowdedCount;
  energyEl.textContent = `${metrics.energyIdlePct.toFixed(1)}%`;

  // Charts
  const spaceCtx = document.getElementById("spaceUtilChart").getContext("2d");
  const hourlyCtx = document.getElementById("hourlyTrendChart").getContext("2d");
  renderSpaceUtilChart(spaceCtx, metrics.spaceUtilization);
  renderHourlyTrendChart(hourlyCtx, metrics.hourlyUtilization);

  // AI Insights
  const insightsHtml = generateInsights(metrics);
  document.getElementById("insights-container").innerHTML = insightsHtml;
}

// ---------- Event wiring ----------
document.addEventListener("DOMContentLoaded", () => {
  const fileInput = document.getElementById("fileInput");
  const uploadButton = document.getElementById("uploadButton");
  const sampleButton = document.getElementById("sampleButton");

  // Capture file text when a CSV is selected
  fileInput.addEventListener("change", event => {
    const file = event.target.files[0];
    if (!file) {
      uploadedFileText = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      uploadedFileText = e.target.result;
    };
    reader.readAsText(file);
  });

  // Use uploaded file data
  uploadButton.addEventListener("click", () => {
    if (!uploadedFileText) {
      alert("Please select a CSV file first.");
      return;
    }
    try {
      facilityData = parseCsv(uploadedFileText);
      if (!facilityData.length) {
        alert("No valid rows found in the CSV file.");
        return;
      }
      updateDashboard(facilityData);
    } catch (err) {
      console.error(err);
      alert("Error parsing CSV. Please check the format.");
    }
  });

  // Load sample data
  sampleButton.addEventListener("click", () => {
    facilityData = parseCsv(SAMPLE_CSV);
    updateDashboard(facilityData);
  });
});
