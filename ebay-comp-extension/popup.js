const DEFAULTS = {
  enabled: true,
  backendUrl: "http://127.0.0.1:8787",
  itemSelector: "li.s-item, div.s-card, [data-testid='item-card']",
  titleSelector: ".s-item__title, .s-card__title, [data-testid='item-title']",
  marginPct: 30,
};

function load() {
  chrome.storage.sync.get(DEFAULTS, (settings) => {
    document.getElementById("enabled").checked = settings.enabled;
    document.getElementById("backendUrl").value = settings.backendUrl;
    document.getElementById("itemSelector").value = settings.itemSelector;
    document.getElementById("titleSelector").value = settings.titleSelector;
    document.getElementById("marginPct").value = settings.marginPct;
  });
}

function save() {
  const settings = {
    enabled: document.getElementById("enabled").checked,
    backendUrl: document.getElementById("backendUrl").value.trim(),
    itemSelector: document.getElementById("itemSelector").value.trim(),
    titleSelector: document.getElementById("titleSelector").value.trim(),
    marginPct: Number(document.getElementById("marginPct").value) || 30,
  };
  chrome.storage.sync.set(settings, () => {
    document.getElementById("status").textContent = "Saved. Reload the eBay tab to apply.";
    setTimeout(() => (document.getElementById("status").textContent = ""), 2000);
  });
}

document.getElementById("save").addEventListener("click", save);
load();
