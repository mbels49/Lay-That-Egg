const DEFAULTS = {
  enabled: true,
  backendUrl: "http://127.0.0.1:8787",
  titleSelector: "[data-testid='product-title'], .listing-title, h1",
  bidSelector: "[data-testid='current-bid'], .current-bid, .bid-amount",
  marginPct: 30,
};

function load() {
  chrome.storage.sync.get(DEFAULTS, (settings) => {
    document.getElementById("enabled").checked = settings.enabled;
    document.getElementById("backendUrl").value = settings.backendUrl;
    document.getElementById("titleSelector").value = settings.titleSelector;
    document.getElementById("bidSelector").value = settings.bidSelector;
    document.getElementById("marginPct").value = settings.marginPct;
  });
}

function save() {
  const settings = {
    enabled: document.getElementById("enabled").checked,
    backendUrl: document.getElementById("backendUrl").value.trim(),
    titleSelector: document.getElementById("titleSelector").value.trim(),
    bidSelector: document.getElementById("bidSelector").value.trim(),
    marginPct: Number(document.getElementById("marginPct").value) || 30,
  };
  chrome.storage.sync.set(settings, () => {
    document.getElementById("status").textContent = "Saved.";
    setTimeout(() => (document.getElementById("status").textContent = ""), 1500);
  });
}

document.getElementById("save").addEventListener("click", save);
load();
