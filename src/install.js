// Install button and offline support.
const button = document.getElementById("installBtn"), help = document.getElementById("installHelp");
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isMacSafari = !isIOS && /Mac/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent);
let prompt = null;

if (!installed && (isIOS || isMacSafari)) button.hidden = false;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; button.hidden = false; });
addEventListener("appinstalled", () => { button.hidden = help.hidden = true; });

button.onclick = async () => {
  if (prompt) {
    const p = prompt;
    prompt = null;
    button.hidden = true; // the browser allows each prompt once, and offers a new one later
    await p.prompt();
    return;
  }
  help.textContent = isIOS ? "Tap your browser's Share button, then Add to Home Screen." : "In Safari's menu bar, choose File, then Add to Dock.";
  help.hidden = !help.hidden;
};

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
