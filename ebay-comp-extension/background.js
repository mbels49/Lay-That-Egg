const DEFAULT_BACKEND_URL = "http://127.0.0.1:8787";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "PRODUCT_PRICE") return false;

  chrome.storage.sync.get({ backendUrl: DEFAULT_BACKEND_URL }, ({ backendUrl }) => {
    fetch(`${backendUrl}/api/product-price`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message.payload),
    })
      .then((res) => res.json())
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
  });

  // Keep the message channel open for the async fetch above.
  return true;
});
