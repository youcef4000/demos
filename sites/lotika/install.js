import { runtime, root } from "./ui.js";
let promptEvent;
const buttons = new Set();
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptEvent = e;
  buttons.forEach((b) => (b.hidden = false));
});
export async function setupInstall(button) {
  if (button) {
    buttons.add(button);
    button.hidden = !promptEvent;
    button.onclick = async () => {
      if (promptEvent) {
        await promptEvent.prompt();
        await promptEvent.userChoice;
        promptEvent = null;
        buttons.forEach((b) => (b.hidden = true));
      }
    };
  }
  if ((await runtime) === "demo" && "serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register(new URL("sw.js", root), {
        scope: root.pathname,
      });
    } catch {
      /* Browsing also works without offline storage. */
    }
  }
}
