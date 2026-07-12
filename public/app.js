const REPO = "https://github.com/samthedataman/supafone-hackathon-projects";
const STORAGE_KEY = "supafone-hackathon-saved-projects";

function loadSavedProjects() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return new Set(Array.isArray(saved) ? saved.filter((value) => typeof value === "string") : []);
  } catch {
    return new Set();
  }
}

const state = {
  meta: null,
  projects: [],
  activeProject: null,
  saved: loadSavedProjects(),
  requestId: 0,
};

const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[char]);
}

function showToast(message, tone = "info") {
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast show ${tone === "error" ? "error" : ""}`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.className = "toast"; }, 3000);
}

async function api(path) {
  const response = await fetch(path);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

function addOptions(select, values, valueOf = (item) => item, labelOf = (item) => item) {
  select.insertAdjacentHTML("beforeend", values.map((item) => (
    `<option value="${escapeHtml(valueOf(item))}">${escapeHtml(labelOf(item))}</option>`
  )).join(""));
}

function filterParams() {
  const params = new URLSearchParams();
  const mapping = {
    q: $("search").value,
    vibe: $("vibe").value,
    maxHours: $("maxHours").value,
    difficulty: $("difficulty").value,
    category: $("category").value,
    skill: $("skill").value,
  };
  Object.entries(mapping).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params;
}

function activeMatchText() {
  const labels = [];
  if ($("vibe").value) labels.push($("vibe").selectedOptions[0].textContent);
  if ($("maxHours").value) labels.push($("maxHours").selectedOptions[0].textContent);
  if ($("difficulty").value) labels.push($("difficulty").value);
  if ($("category").value) labels.push($("category").value);
  if ($("skill").value) labels.push($("skill").value);
  return labels.join(" / ") || "All ideas";
}

function card(project) {
  const saved = state.saved.has(project.slug);
  return `
    <article class="project-card ${saved ? "saved" : ""}" data-slug="${project.slug}">
      <div class="card-top">
        <span class="category">${escapeHtml(project.category)}</span>
        <span class="saved-mark">${saved ? "Saved" : ""}</span>
      </div>
      <div>
        <h3>${escapeHtml(project.title)}</h3>
        <p class="tagline">${escapeHtml(project.tagline)}</p>
      </div>
      <div class="card-meta">
        <span>${project.hours}h</span>
        <span>${escapeHtml(project.difficulty)}</span>
        <span>Team ${escapeHtml(project.teamSize)}</span>
      </div>
      <div class="skill-list">${project.skills.slice(0, 3).map((skill) => `<span>${escapeHtml(skill)}</span>`).join("")}</div>
      <button class="view-project" type="button" data-open="${project.slug}">Open project brief</button>
    </article>
  `;
}

function renderProjects() {
  const visible = $("onlyClaimed").checked
    ? state.projects.filter((project) => state.saved.has(project.slug))
    : state.projects;
  $("projectGrid").innerHTML = visible.map(card).join("");
  $("projectGrid").hidden = visible.length === 0;
  $("emptyState").hidden = visible.length !== 0;
  $("resultCount").textContent = `${visible.length} ${visible.length === 1 ? "project" : "projects"}`;
  $("activeMatch").textContent = $("onlyClaimed").checked ? "Saved projects" : activeMatchText();
  $("claimedCount").textContent = state.saved.size;
  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openProject(button.dataset.open));
  });
}

async function loadProjects() {
  const requestId = ++state.requestId;
  try {
    const payload = await api(`/api/projects?${filterParams()}`);
    if (requestId !== state.requestId) return;
    state.projects = payload.projects;
    renderProjects();
  } catch (error) {
    showToast(error.message, "error");
  }
}

function teamIssueUrl(project) {
  const params = new URLSearchParams({
    template: "team-up.yml",
    title: `[Team up] ${project.title}`,
  });
  return `${REPO}/issues/new?${params}`;
}

function fillList(id, values) {
  $(id).innerHTML = values.map((value) => `<li>${escapeHtml(value)}</li>`).join("");
}

async function openProject(slug) {
  try {
    const { project } = await api(`/api/projects/${encodeURIComponent(slug)}`);
    state.activeProject = project;
    $("detailCategory").textContent = project.category;
    $("detailTitle").textContent = project.title;
    $("detailTagline").textContent = project.tagline;
    $("detailSummary").textContent = project.summary;
    $("detailDemo").textContent = project.demoMoment;
    $("detailMeta").innerHTML = [
      `${project.hours} hours`, project.difficulty, `Team ${project.teamSize}`,
      ...project.skills,
    ].map((value) => `<span>${escapeHtml(value)}</span>`).join("");
    fillList("detailMvp", project.mvp);
    fillList("detailStretch", project.stretch);
    $("detailRoles").innerHTML = project.roles.map((role) => `<span>${escapeHtml(role)}</span>`).join("");
    $("detailPrompt").textContent = project.starterPrompt;
    $("teamUp").href = teamIssueUrl(project);
    updateSaveButton();
    $("projectDialog").showModal();
  } catch (error) {
    showToast(error.message, "error");
  }
}

function updateSaveButton() {
  const saved = state.activeProject && state.saved.has(state.activeProject.slug);
  $("saveProject").textContent = saved ? "Saved" : "Save project";
  $("saveProject").classList.toggle("saved", Boolean(saved));
}

function toggleSave() {
  if (!state.activeProject) return;
  const slug = state.activeProject.slug;
  if (state.saved.has(slug)) state.saved.delete(slug);
  else state.saved.add(slug);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.saved]));
  updateSaveButton();
  renderProjects();
  showToast(state.saved.has(slug) ? "Project saved." : "Project removed.");
}

function resetFilters() {
  ["search", "vibe", "maxHours", "difficulty", "category", "skill"].forEach((id) => {
    $(id).value = "";
  });
  $("onlyClaimed").checked = false;
  loadProjects();
}

function surprise() {
  const pool = state.projects;
  if (!pool.length) {
    showToast("Clear a filter to reveal more projects.", "error");
    return;
  }
  openProject(pool[Math.floor(Math.random() * pool.length)].slug);
}

async function initialize() {
  try {
    state.meta = await api("/api/meta");
    $("projectTotal").textContent = state.meta.projectCount;
    addOptions($("vibe"), state.meta.vibes, (item) => item.id, (item) => item.label);
    addOptions($("difficulty"), state.meta.difficulties);
    addOptions($("category"), state.meta.categories);
    addOptions($("skill"), state.meta.skills);

    let searchTimer;
    $("search").addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadProjects, 160);
    });
    ["vibe", "maxHours", "difficulty", "category", "skill"].forEach((id) => {
      $(id).addEventListener("change", loadProjects);
    });
    $("onlyClaimed").addEventListener("change", renderProjects);
    $("resetFilters").addEventListener("click", resetFilters);
    $("emptyReset").addEventListener("click", resetFilters);
    $("surprise").addEventListener("click", surprise);
    $("closeDialog").addEventListener("click", () => $("projectDialog").close());
    $("projectDialog").addEventListener("click", (event) => {
      if (event.target === $("projectDialog")) $("projectDialog").close();
    });
    $("saveProject").addEventListener("click", toggleSave);
    $("copyPrompt").addEventListener("click", async () => {
      if (!state.activeProject) return;
      try {
        await navigator.clipboard.writeText(state.activeProject.starterPrompt);
        showToast("Starter prompt copied.");
      } catch {
        showToast("Clipboard access is unavailable. Select the prompt to copy it.", "error");
      }
    });
    await loadProjects();
  } catch (error) {
    showToast(error.message, "error");
  }
}

initialize();
