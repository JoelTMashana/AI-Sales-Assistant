(function () {
    const IFRAME_URL =
      "https://ai-sales-assistant-brown.vercel.app/embed";
  
    // ---- BUBBLE (launcher) ----
    const bubble = document.createElement("div");
    bubble.id = "ai-assistant-bubble";
    bubble.style = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #000;
      color: #fff;
      font-size: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 2147483647;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    bubble.textContent = "🛒";
    document.body.appendChild(bubble);
  
    // ---- FULLSCREEN OVERLAY ----
    const overlay = document.createElement("div");
    overlay.id = "ai-assistant-overlay";
    overlay.style = `
      position: fixed;
      inset: 0;
      background: rgba(17, 17, 17, 0.45);
      backdrop-filter: blur(12px);          /* ← blur the page behind */
      -webkit-backdrop-filter: blur(12px);  /* ← Safari */
      z-index: 2147483646;
      display: none;
    `;
  
    // ---- CLOSE "X" (small clickable area only) ----
    const closeDiv = document.createElement("div");
    closeDiv.innerHTML = "✕";
    closeDiv.style = `
      position: fixed;
      top: 12px;
      right: 24px;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 2147483648;
      font-size: 24px;
      line-height: 1;
      background: transparent;
      color: #000;
      padding: 0;
      margin: 0;
      box-sizing: border-box;
    `;
    overlay.appendChild(closeDiv);
  
    // ---- FULLSCREEN IFRAME ----
    const iframe = document.createElement("iframe");
    iframe.id = "ai-assistant-iframe";
    iframe.src = IFRAME_URL;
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
  
    document.body.appendChild(overlay);
  
    const openAssistant = () => {
      overlay.style.display = "block";
      document.body.style.overflow = "hidden";
      bubble.style.display = "none";
    };
  
    const closeAssistant = () => {
      overlay.style.display = "none";
      document.body.style.overflow = "";
      bubble.style.display = "flex";
    };
  
    bubble.addEventListener("click", openAssistant);
    closeDiv.addEventListener("click", closeAssistant);
  })();
  