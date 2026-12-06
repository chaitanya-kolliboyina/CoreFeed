const HOSTS = {
  prod: "https://corefeed-plum.vercel.app",
  local: "http://localhost:3000",
};

let currentEnv = "prod";

function getBaseUrl() {
  return HOSTS[currentEnv] || HOSTS.prod;
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const clockEl = document.getElementById("clock");
  if (clockEl) clockEl.textContent = `${hh}:${mm}`;
}

function applyLinks() {
  const base = getBaseUrl();
  const brandLink = document.getElementById("brand-link");
  const openFull = document.getElementById("open-full");
  const hostLabel = document.getElementById("host-label");

  if (brandLink) brandLink.href = `${base}/feed`;
  if (openFull) openFull.href = `${base}/feed`;
  if (hostLabel) hostLabel.textContent = `Connected to ${base}`;

  document.querySelectorAll(".tile[data-tab]").forEach((tile) => {
    const tab = tile.getAttribute("data-tab");
    tile.href = `${base}/feed?tab=${encodeURIComponent(tab || "for-you")}`;
  });

  document.getElementById("env-prod")?.classList.toggle("active", currentEnv === "prod");
  document.getElementById("env-local")?.classList.toggle("active", currentEnv === "local");
}

async function setEnv(env) {
  currentEnv = env === "local" ? "local" : "prod";
  applyLinks();
  if (typeof chrome !== "undefined" && chrome.storage?.sync) {
    await chrome.storage.sync.set({ corefeedEnv: currentEnv });
  }
}

async function init() {
  updateClock();
  setInterval(updateClock, 15000);

  if (typeof chrome !== "undefined" && chrome.storage?.sync) {
    try {
      const stored = await chrome.storage.sync.get("corefeedEnv");
      if (stored?.corefeedEnv === "local" || stored?.corefeedEnv === "prod") {
        currentEnv = stored.corefeedEnv;
      }
    } catch {
      // Fallback to default hosted URL
    }
  }

  applyLinks();

  document.getElementById("env-prod")?.addEventListener("click", () => {
    void setEnv("prod");
  });
  document.getElementById("env-local")?.addEventListener("click", () => {
    void setEnv("local");
  });

  document.getElementById("search-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("search-input");
    const q = input?.value?.trim() || "";
    const target = q
      ? `${getBaseUrl()}/feed?q=${encodeURIComponent(q)}`
      : `${getBaseUrl()}/feed`;
    window.location.href = target;
  });
}

void init();
