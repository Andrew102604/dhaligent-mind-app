import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "./styles.css";
import { registerSW } from "virtual:pwa-register";

registerSW({ immediate: true });

// Start downloading every Story video once the worker is active. The worker
// stores complete MP4 responses; later video playback and seeking work offline.
async function prepareOfflineVideos(registration) {
  if (!navigator.onLine || !registration) return;
  const worker = registration.active || registration.waiting;
  if (!worker) return;

  try {
    const channel = new MessageChannel();
    channel.port1.onmessage = ({ data }) => {
      try {
        localStorage.setItem("dm26_video_cache_status", JSON.stringify(data));
      } catch {}
      window.dispatchEvent(new CustomEvent("dm26-video-cache-status", { detail: data }));
    };
    worker.postMessage({ type: "DM_CACHE_STORY_VIDEOS" }, [channel.port2]);
  } catch (error) {
    console.warn("Could not start offline Story video preparation:", error);
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.ready.then(registration => prepareOfflineVideos(registration)).catch(() => {});
  window.addEventListener("online", async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      prepareOfflineVideos(registration);
    } catch {}
  });
}

createRoot(document.getElementById("root")).render(<App />);
