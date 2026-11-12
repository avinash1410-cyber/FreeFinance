(() => {
  if (window.top !== window || document.getElementById("freefinance-assistant-host")) return;

  const host = document.createElement("div");
  host.id = "freefinance-assistant-host";
  host.style.position = "fixed";
  host.style.inset = "auto auto 0 0";
  host.style.zIndex = "2147483647";
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .launcher {
      position: fixed; left: 22px; bottom: 22px; z-index: 2;
      display: grid; place-items: center; width: 58px; height: 58px;
      border: 1px solid rgba(255,255,255,.22); border-radius: 50%;
      color: #071711; background: linear-gradient(140deg,#9cf2c7,#32c58d);
      box-shadow: 0 8px 28px rgba(0,0,0,.28), 0 0 0 5px rgba(77,214,157,.14);
      font: 800 21px/1 system-ui,sans-serif; cursor: pointer;
      transition: transform .16s ease, box-shadow .16s ease;
    }
    .launcher:hover { transform: translateY(-2px) scale(1.03); box-shadow: 0 12px 32px rgba(0,0,0,.34), 0 0 0 7px rgba(77,214,157,.18); }
    .launcher:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
    .panel {
      position: fixed; left: 22px; bottom: 94px; z-index: 1;
      width: min(410px, calc(100vw - 36px)); height: min(690px, calc(100vh - 116px));
      min-height: 420px; overflow: hidden; border: 1px solid rgba(255,255,255,.18);
      border-radius: 18px; background: #0c141d;
      box-shadow: 0 22px 70px rgba(0,0,0,.46), 0 4px 18px rgba(0,0,0,.24);
      transform-origin: bottom left; animation: appear .16s ease-out;
    }
    .panel[hidden] { display: none; }
    iframe { display: block; width: 100%; height: 100%; border: 0; background: #0c141d; }
    @keyframes appear { from { opacity: 0; transform: translateY(8px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @media (max-width: 480px) {
      .launcher { left: 14px; bottom: 14px; width: 54px; height: 54px; }
      .panel { left: 12px; bottom: 80px; width: calc(100vw - 24px); height: calc(100vh - 96px); min-height: 360px; }
    }
    @media (prefers-reduced-motion: reduce) { .launcher, .panel { animation: none; transition: none; } }
  `;

  const panel = document.createElement("div");
  panel.className = "panel";
  panel.hidden = true;

  const frame = document.createElement("iframe");
  frame.title = "FreeFinance document assistant";
  frame.setAttribute("allow", "clipboard-read; clipboard-write");
  frame.src = chrome.runtime.getURL("index.html#embedded");
  panel.appendChild(frame);

  const button = document.createElement("button");
  button.className = "launcher";
  button.type = "button";
  button.setAttribute("aria-label", "Open FreeFinance assistant");
  button.setAttribute("aria-expanded", "false");
  button.title = "Ask FreeFinance assistant";
  button.textContent = "F";

  function setOpen(open) {
    panel.hidden = !open;
    button.textContent = open ? "×" : "F";
    button.setAttribute("aria-label", open ? "Close FreeFinance assistant" : "Open FreeFinance assistant");
    button.setAttribute("aria-expanded", String(open));
    button.title = open ? "Close assistant" : "Ask FreeFinance assistant";
    if (open) frame.contentWindow?.focus();
  }

  button.addEventListener("click", () => setOpen(panel.hidden));
  shadow.append(style, panel, button);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      button.focus();
    }
  });
})();
