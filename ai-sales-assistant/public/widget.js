(function () {

  // if (window.matchMedia && !window.matchMedia("(min-width: 1280px)").matches) {
  //   return;
  // }

  const IFRAME_URL = "https://ai-sales-assistant-brown.vercel.app/embed";
  const IFRAME_ORIGIN = new URL(IFRAME_URL).origin;

  // ---- BUBBLE (launcher) ----
  const bubble = document.createElement("div");
  bubble.id = "ai-assistant-bubble";
  bubble.setAttribute("role", "button");
  bubble.setAttribute("aria-label", "Shopping assistant");
  
  document.body.appendChild(bubble);

  // ---- FULLSCREEN OVERLAY ----
  const overlay = document.createElement("div");
  overlay.id = "ai-assistant-overlay";
  overlay.style = `
    position: fixed;
    inset: 0;
    background: rgba(17, 17, 17, 0.45);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    z-index: 2147483646;
  `;
  overlay.style.display = "none";

  // ---- FULLSCREEN IFRAME ----
  const iframe = document.createElement("iframe");
  iframe.id = "ai-assistant-iframe";
  iframe.src = IFRAME_URL;
  iframe.allow = "microphone";
  iframe.style = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: none;
    background: transparent;
  `;
  iframe.allowTransparency = "true";

  overlay.appendChild(iframe);

  // Animation + bubble styles
  const style = document.createElement("style");
  style.textContent = `
    /* Aurora orb bubble */
    #ai-assistant-bubble {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      border-radius: 9999px;
      cursor: pointer;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.35);
      background-image:
        radial-gradient(circle at 30% 20%, rgba(255,255,255,0.95), transparent 55%),
        radial-gradient(circle at 70% 80%, rgba(255,255,255,0.7), transparent 55%),
        linear-gradient(120deg,#ff6fd8,#7356ff,#4fd1ff,#ff6fd8);
      background-size: 120% 120%, 120% 120%, 220% 220%;
      background-position: center, center, 0% 50%;
      animation: ai-orb 6s ease-in-out infinite;
      transition: transform 160ms ease-out, box-shadow 160ms ease-out;
    }

    #ai-assistant-bubble::before {
      content: "";
      position: absolute;
      inset: -8px;
      border-radius: inherit;
      background: radial-gradient(circle at center, rgba(255,111,216,0.35), transparent 70%);
      filter: blur(8px);
      opacity: 0.85;
      z-index: -1;
    }

    #ai-assistant-bubble:hover {
      transform: translateY(-2px) scale(1.04);
      box-shadow: 0 14px 40px rgba(15, 23, 42, 0.45);
    }

    @keyframes ai-orb {
      0% {
        background-position: center, center, 0% 50%;
      }
      50% {
        background-position: center, center, 100% 50%;
      }
      100% {
        background-position: center, center, 0% 50%;
      }
    }

    /* Overlay + iframe animation */
    #ai-assistant-overlay {
      opacity: 0;
      pointer-events: none;
      transition: opacity 220ms ease-out;
    }

    #ai-assistant-overlay.ai-open {
      opacity: 1;
      pointer-events: auto;
    }

    #ai-assistant-iframe {
      transform: translateY(16px);
      opacity: 0;
      transition: transform 260ms ease-out, opacity 260ms ease-out;
    }

    #ai-assistant-overlay.ai-open #ai-assistant-iframe {
      transform: translateY(0);
      opacity: 1;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(overlay);

  let closeTimer = null;

  function openAssistant() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    overlay.style.display = "block";
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      overlay.classList.add("ai-open");
    });
    bubble.style.display = "none";
  }

  function closeAssistant() {
    overlay.classList.remove("ai-open");
    document.body.style.overflow = "";
    bubble.style.display = "flex";
    closeTimer = setTimeout(() => {
      overlay.style.display = "none";
      closeTimer = null;
    }, 260);
  }

  bubble.addEventListener("click", openAssistant);

  // Listen for postMessage from iframe to close
  window.addEventListener("message", (event) => {
    if (event.origin !== IFRAME_ORIGIN) return;
    const data = event.data;
    if (data && data.type === "AI_ASSISTANT_CLOSE") {
      closeAssistant();
    }
  });
})();
