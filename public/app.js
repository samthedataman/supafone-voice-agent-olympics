const state = {
  config: null,
  race: null,
  pollTimer: null,
};

const $ = (id) => document.getElementById(id);
const runtimeLabel = (id) => state.config?.aiRuntimes.find((item) => item.id === id)?.label || id;
const scenarioLabel = (id) => state.config?.scenarios.find((item) => item.id === id)?.label || id;

function showToast(message, tone = "info") {
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast show ${tone === "error" ? "error" : ""}`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.className = "toast"; }, 3500);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

function optionMarkup(items) {
  return items.map((item) => `<option value="${item.id}">${item.label}</option>`).join("");
}

function addAgent(seed = {}) {
  const limits = state.config.limits;
  const list = $("agentList");
  if (list.children.length >= limits.maxAgents) {
    showToast(`The tournament supports up to ${limits.maxAgents} agents.`, "error");
    return;
  }
  const fragment = $("agentTemplate").content.cloneNode(true);
  const entry = fragment.querySelector(".agent-entry");
  entry.querySelector(".agent-name").value = seed.name || `Agent ${list.children.length + 1}`;
  entry.querySelector(".agent-phone").value = seed.toNumber || "";
  const runtime = entry.querySelector(".agent-runtime");
  runtime.innerHTML = optionMarkup(state.config.aiRuntimes);
  runtime.value = seed.aiProvider || state.config.aiRuntimes[list.children.length % state.config.aiRuntimes.length].id;
  const telephony = entry.querySelector(".agent-telephony");
  telephony.innerHTML = optionMarkup(state.config.telephonyTargets);
  telephony.value = seed.telephonyProvider || "twilio";
  entry.querySelector(".remove-agent").addEventListener("click", () => {
    if (list.children.length <= limits.minAgents) {
      showToast(`Keep at least ${limits.minAgents} agents in the tournament.`, "error");
      return;
    }
    entry.remove();
    renumberAgents();
  });
  list.appendChild(fragment);
  renumberAgents();
}

function renumberAgents() {
  const entries = [...document.querySelectorAll(".agent-entry")];
  entries.forEach((entry, index) => {
    entry.querySelector(".agent-number").textContent = `Agent ${index + 1}`;
  });
  $("agentCount").textContent = `${entries.length} / ${state.config.limits.maxAgents}`;
}

function formPayload() {
  return {
    scenario: $("scenario").value,
    authorized: $("authorized").checked,
    agents: [...document.querySelectorAll(".agent-entry")].map((entry) => ({
      name: entry.querySelector(".agent-name").value,
      toNumber: entry.querySelector(".agent-phone").value,
      aiProvider: entry.querySelector(".agent-runtime").value,
      telephonyProvider: entry.querySelector(".agent-telephony").value,
    })),
  };
}

function statusClass(status) {
  if (status === "completed") return "completed";
  if (status === "failed") return "failed";
  return "running";
}

function scoreRows(race) {
  const ranked = new Map(race.leaderboard.map((entry) => [entry.id, entry.rank]));
  const sorted = [...race.entries].sort((a, b) => {
    const rankA = ranked.get(a.id) || 99;
    const rankB = ranked.get(b.id) || 99;
    return rankA - rankB || a.name.localeCompare(b.name);
  });
  $("scoreRows").innerHTML = sorted.map((entry) => `
    <tr>
      <td>${ranked.get(entry.id) || "--"}</td>
      <td><strong>${escapeHtml(entry.name)}</strong><br><span class="runtime">${entry.numberHint}</span></td>
      <td><span class="runtime">${escapeHtml(runtimeLabel(entry.aiProvider))}</span></td>
      <td><span class="status-dot ${statusClass(entry.status)}"></span>${escapeHtml(entry.status)}</td>
      <td>${entry.turns}</td>
      <td class="score-column"><span class="score">${entry.score ?? "--"}</span></td>
    </tr>
  `).join("");
}

function renderPodium(race) {
  const byRank = new Map(race.leaderboard.map((entry) => [entry.rank, entry]));
  const order = [2, 1, 3];
  [...$("podium").children].forEach((place, index) => {
    const rank = order[index];
    const entry = byRank.get(rank);
    place.querySelector("strong").textContent = entry?.name || "Waiting";
    place.querySelector("small").textContent = entry ? `${entry.score} points` : "--";
  });
}

function latestFeedText(entry) {
  if (entry.error) return entry.error;
  if (entry.verdict?.summary) return entry.verdict.summary;
  if (entry.verdict?.evidence) return entry.verdict.evidence;
  const turn = entry.transcript?.at(-1);
  if (turn?.text) return `${turn.role || "call"}: ${turn.text}`;
  return entry.status === "starting" ? "Preparing call" : `Call is ${entry.status}`;
}

function renderFeed(race) {
  $("feedCount").textContent = `${race.entries.length} calls`;
  $("feedList").innerHTML = race.entries.map((entry) => `
    <article class="feed-item">
      <strong>${escapeHtml(entry.name)}</strong>
      <span class="feed-copy" title="${escapeHtml(latestFeedText(entry))}">${escapeHtml(latestFeedText(entry))}</span>
      <span class="feed-score">${entry.score ?? "--"}</span>
    </article>
  `).join("");
}

function renderRace(race) {
  state.race = race;
  $("raceScenario").textContent = scenarioLabel(race.scenario);
  $("raceStatus").textContent = race.status;
  $("raceStatus").className = `race-status ${race.status}`;
  scoreRows(race);
  renderPodium(race);
  renderFeed(race);
  if (race.status === "completed") {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
    $("runState").textContent = "Ready";
    $("runRace").disabled = false;
    showToast("Tournament complete.");
  }
}

async function refreshRace() {
  if (!state.race?.id) return;
  try {
    renderRace(await api(`/api/races/${encodeURIComponent(state.race.id)}`));
  } catch (error) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
    $("runRace").disabled = false;
    $("runState").textContent = "Retry";
    showToast(error.message, "error");
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

async function startRace(event) {
  event.preventDefault();
  if (!$("raceForm").reportValidity()) return;
  $("runRace").disabled = true;
  $("runState").textContent = "Starting";
  clearInterval(state.pollTimer);
  try {
    const race = await api("/api/races", {
      method: "POST",
      body: JSON.stringify(formPayload()),
    });
    renderRace(race);
    if (race.status !== "completed") {
      state.pollTimer = setInterval(refreshRace, state.config.demoMode ? 900 : 2500);
    }
  } catch (error) {
    $("runRace").disabled = false;
    $("runState").textContent = "Retry";
    showToast(error.message, "error");
  }
}

async function initialize() {
  try {
    state.config = await api("/api/config");
    $("modeBadge").textContent = state.config.demoMode ? "Demo mode" : "Live calls";
    $("modeBadge").classList.toggle("live", !state.config.demoMode);
    $("apiStatus").textContent = state.config.demoMode ? "No billable calls" : "Supafone grader connected";
    $("scenario").innerHTML = optionMarkup(state.config.scenarios);
    $("scenario").addEventListener("change", () => {
      const selected = state.config.scenarios.find((item) => item.id === $("scenario").value);
      $("scenarioDescription").textContent = selected?.description || "";
    });
    $("scenario").dispatchEvent(new Event("change"));
    const demoNumbers = state.config.demoMode ? ["+14155550101", "+14155550102"] : ["", ""];
    addAgent({ name: "Agent Alpha", toNumber: demoNumbers[0], aiProvider: "vapi" });
    addAgent({ name: "Agent Beta", toNumber: demoNumbers[1], aiProvider: "gpt_realtime" });
    $("addAgent").addEventListener("click", () => addAgent());
    $("raceForm").addEventListener("submit", startRace);
  } catch (error) {
    $("modeBadge").textContent = "Offline";
    $("apiStatus").textContent = "Server unavailable";
    showToast(error.message, "error");
  }
}

initialize();
