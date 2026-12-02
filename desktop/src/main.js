// Desktop connection screen. AI configuration belongs to the backend.
if (!window.__TAURI__?.core) {
  document.getElementById("status-line").textContent = "Open this screen inside the Orovi desktop app.";
  document.getElementById("open-btn").disabled = true;
} else {
  const { invoke } = window.__TAURI__.core;
  const statusLine = document.getElementById("status-line");
  const dataDir = document.getElementById("data-dir");
  const startButton = document.getElementById("open-btn");
  const retryButton = document.getElementById("retry-btn");
  let starting = false;

  async function refresh() {
    try {
      const [dir, hub] = await Promise.all([invoke("data_dir"), invoke("hub_status")]);
      dataDir.textContent = `App data: ${dir}`;
      statusLine.textContent = hub.reachable
        ? "Orovi is connected. You can use your workspace."
        : "Start Orovi to connect your workspace.";
      startButton.classList.toggle("hidden", hub.reachable);
      retryButton.classList.toggle("hidden", !hub.reachable);
      return hub.reachable;
    } catch {
      statusLine.textContent = "Could not check the connection. Try again.";
      retryButton.classList.remove("hidden");
      return false;
    }
  }

  startButton.addEventListener("click", async () => {
    if (starting) return;
    starting = true;
    startButton.disabled = true;
    retryButton.disabled = true;
    statusLine.textContent = "Connecting Orovi…";
    try {
      await invoke("start_hub");
      let connected = false;
      for (let attempt = 0; attempt < 12; attempt++) {
        connected = await refresh();
        if (connected) break;
        statusLine.textContent = "Connecting Orovi…";
        await new Promise(resolve => window.setTimeout(resolve, 500));
      }
      if (!connected) {
        statusLine.textContent = "Orovi is taking longer to connect. Check the connection again in a moment.";
        retryButton.classList.remove("hidden");
      }
    } catch {
      statusLine.textContent = "Could not start Orovi. Check your app setup and try again.";
      retryButton.classList.remove("hidden");
    } finally {
      starting = false;
      startButton.disabled = false;
      retryButton.disabled = false;
    }
  });
  retryButton.addEventListener("click", refresh);
  refresh();
}
