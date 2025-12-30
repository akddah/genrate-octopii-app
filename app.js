const statusEl = document.getElementById("status");
const previewEl = document.getElementById("payloadPreview");
const submitBtn = document.getElementById("submitBtn");
const resetBtn = document.getElementById("resetBtn");

const FIXED_OWNER = "akddah";
const FIXED_REPO = "git_action";
const FIXED_EVENT_TYPE = "customization";

const fields = {
  token: document.getElementById("token"),
  packageName: document.getElementById("packageName"),
  appName: document.getElementById("appName"),
  baseUrl: document.getElementById("baseUrl"),
  primaryColor: document.getElementById("primaryColor"),
  logo: document.getElementById("logo"),
  appIcon: document.getElementById("appIcon"),
};

const normalizeBaseUrl = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const normalizeColor = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith("#")) return trimmed;
  return `#${trimmed}`;
};

const normalizeDriveLink = (value) => {
  const trimmed = value.trim();
  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveMatch) {
    return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  return trimmed;
};

const buildPayload = () => {
  return {
    event_type: FIXED_EVENT_TYPE,
    client_payload: {
      package_name: fields.packageName.value.trim(),
      app_name: fields.appName.value.trim(),
      baseUrl: normalizeBaseUrl(fields.baseUrl.value),
      primary_color: normalizeColor(fields.primaryColor.value),
      logo: normalizeDriveLink(fields.logo.value),
      app_icon: normalizeDriveLink(fields.appIcon.value),
    },
  };
};

const updatePreview = () => {
  const payload = buildPayload();
  previewEl.textContent = JSON.stringify(payload, null, 2);
};

const setStatus = (message, state = "idle") => {
  statusEl.textContent = message;
  statusEl.className = `status ${state}`;
};

const validate = () => {
  for (const key of Object.keys(fields)) {
    if (!fields[key].value.trim()) {
      setStatus(`Missing value: ${fields[key].previousElementSibling.textContent}.`, "error");
      return false;
    }
  }

  return true;
};

const runDispatch = async () => {
  if (!validate()) return;

  submitBtn.disabled = true;
  setStatus("Sending request to GitHub...", "idle");

  const payload = buildPayload();
  const owner = FIXED_OWNER;
  const repo = FIXED_REPO;

  try {
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${fields.token.value.trim()}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (response.ok) {
      setStatus("Request accepted. Check the Actions tab for progress.", "success");
    } else {
      const detail = await response.text();
      setStatus(`Request failed (${response.status}). ${detail}`, "error");
    }
  } catch (error) {
    setStatus(`Network error: ${error.message}`, "error");
  } finally {
    submitBtn.disabled = false;
  }
};

Object.values(fields).forEach((input) => {
  input.addEventListener("input", updatePreview);
});

submitBtn.addEventListener("click", runDispatch);
resetBtn.addEventListener("click", () => {
  Object.values(fields).forEach((input) => {
    input.value = "";
  });
  updatePreview();
  setStatus("Waiting for input.", "idle");
});

updatePreview();
