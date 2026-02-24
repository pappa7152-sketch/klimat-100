

document.addEventListener("DOMContentLoaded", () => {

  const FORCE_FALLBACK_DOMAINS = new Set([
    "www.ipcc.ch",
    "ipcc.ch",
    "www.eea.europa.eu",
    "eea.europa.eu",
    "www.smhi.se",
    "smhi.se",
  ]);

  const modal = createModal();
  document.body.appendChild(modal.overlay);

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;

    if (a.hasAttribute("data-no-modal")) return;

    if (a.closest("[data-modal-root]")) return;

    const href = a.getAttribute("href");
    if (!href) return;

    let url;
    try {
      url = new URL(href, window.location.href);
    } catch {
      return;
    }

    const isHttp = url.protocol === "http:" || url.protocol === "https:";
    const isExternal = isHttp && url.origin !== window.location.origin;
    if (!isExternal) return;

    e.preventDefault();

    if (FORCE_FALLBACK_DOMAINS.has(url.hostname)) {
      modal.openFallback(
        url.href,
        url.hostname,
        `Källan (${url.hostname}) blockerar visning i inbäddad ruta (iframe).`
      );
      return;
    }

    modal.open(url.href, url.hostname);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") modal.close();
  });

  function createModal() {
    const overlay = document.createElement("div");
    overlay.setAttribute("data-modal-root", "true");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.background = "rgba(0,0,0,0.62)";
    overlay.style.display = "none";
    overlay.style.zIndex = "9999";

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) api.close();
    });

    const panel = document.createElement("div");
    panel.style.position = "absolute";
    panel.style.left = "50%";
    panel.style.top = "50%";
    panel.style.transform = "translate(-50%, -50%)";
    panel.style.width = "min(1100px, 92vw)";
    panel.style.height = "min(80vh, 760px)";
    panel.style.background = "#0f1f14";
    panel.style.border = "1px solid rgba(255,255,255,0.12)";
    panel.style.borderRadius = "16px";
    panel.style.overflow = "hidden";
    panel.style.boxShadow = "0 20px 60px rgba(0,0,0,0.6)";

    const banner = document.createElement("div");
    banner.style.display = "flex";
    banner.style.alignItems = "center";
    banner.style.justifyContent = "space-between";
    banner.style.gap = "12px";
    banner.style.padding = "12px 14px";
    banner.style.background = "linear-gradient(90deg, #2e7d32, #1b5e20)";
    banner.style.borderBottom = "1px solid rgba(255,255,255,0.18)";
    banner.style.color = "#fff";

    const left = document.createElement("div");
    left.style.display = "flex";
    left.style.flexDirection = "column";
    left.style.gap = "2px";

    const title = document.createElement("div");
    title.style.fontWeight = "800";
    title.style.fontSize = "0.98rem";
    title.textContent = "Källa (förhandsvisning)";

    const subtitle = document.createElement("div");
    subtitle.style.opacity = "0.92";
    subtitle.style.fontSize = "0.85rem";
    subtitle.style.wordBreak = "break-all";
    subtitle.textContent = "";

    left.appendChild(title);
    left.appendChild(subtitle);

    const right = document.createElement("div");
    right.style.display = "flex";
    right.style.alignItems = "center";
    right.style.gap = "8px";
    right.style.flexWrap = "wrap";

    const linkNewTab = document.createElement("a");
    linkNewTab.textContent = "Öppna i ny flik";
    linkNewTab.href = "#";
    linkNewTab.target = "_blank";
    linkNewTab.rel = "noopener noreferrer";
    linkNewTab.setAttribute("data-no-modal", "true");
    styleLinkAsBtn(linkNewTab, true);

    const btnClose = document.createElement("button");
    btnClose.type = "button";
    btnClose.textContent = "Stäng";
    styleBtn(btnClose);

    right.appendChild(linkNewTab);
    right.appendChild(btnClose);

    banner.appendChild(left);
    banner.appendChild(right);

    const body = document.createElement("div");
    body.style.height = "calc(100% - 54px)";
    body.style.background = "#112519";

    const iframe = document.createElement("iframe");
    iframe.title = "Extern källa";
    iframe.style.border = "0";
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.display = "block";
    iframe.setAttribute("referrerpolicy", "no-referrer");
    iframe.setAttribute("loading", "eager");

    const fallback = document.createElement("div");
    fallback.style.display = "none";
    fallback.style.height = "100%";
    fallback.style.padding = "18px";
    fallback.style.boxSizing = "border-box";
    fallback.style.color = "rgba(241,248,244,0.94)";
    fallback.style.fontFamily = "system-ui, -apple-system, sans-serif";

    fallback.innerHTML = `
      <div style="height:100%; display:flex; align-items:center; justify-content:center;">
        <div style="
          max-width:720px; width:100%;
          background: rgba(17,37,25,0.60);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 14px;
          padding: 18px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.25);
        ">
          <h2 style="margin:0 0 8px 0; font-size:1.1rem; line-height:1.25;">
            Den här källan kan inte visas i en inbäddad ruta
          </h2>
          <p id="modalReason" style="margin:0 0 12px 0; opacity:0.92; line-height:1.5;">
            Vissa webbplatser blockerar inbäddning (iframe) av säkerhetsskäl.
          </p>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <a id="fallbackOpen" href="#" target="_blank" rel="noopener noreferrer" data-no-modal="true" style="
              display:inline-block;
              border:1px solid rgba(255,255,255,0.22);
              border-radius:10px;
              padding:10px 12px;
              font-weight:800;
              color:#fff;
              text-decoration:none;
              background: rgba(0,0,0,0.18);
            ">Öppna i ny flik</a>

            <button id="fallbackClose" type="button" style="
              border:1px solid rgba(255,255,255,0.18);
              border-radius:10px;
              padding:10px 12px;
              cursor:pointer;
              font-weight:800;
              color:#fff;
              background: rgba(0,0,0,0.08);
            ">Stäng</button>
          </div>
        </div>
      </div>
    `;

    body.appendChild(iframe);
    body.appendChild(fallback);

    panel.appendChild(banner);
    panel.appendChild(body);
    overlay.appendChild(panel);

    let currentUrl = "";
    let currentHost = "";
    let loadTimer = null;
    let mode = "iframe"; 

    btnClose.addEventListener("click", () => api.close());

    function setMode(newMode) {
      mode = newMode;

      if (mode === "iframe") {
        panel.style.height = "min(80vh, 760px)";
        iframe.style.display = "block";
        fallback.style.display = "none";
      } else {
        panel.style.height = "min(55vh, 520px)";
        iframe.style.display = "none";
        fallback.style.display = "block";

        const reasonEl = fallback.querySelector("#modalReason");
        if (reasonEl) {
          reasonEl.textContent = `Källan (${currentHost || "extern webbplats"}) blockerar visning i inbäddad ruta (iframe).`;
        }

        const openA = fallback.querySelector("#fallbackOpen");
        const closeBtn = fallback.querySelector("#fallbackClose");
        if (openA) openA.href = currentUrl || "#";
        if (closeBtn) closeBtn.onclick = () => api.close();
      }
    }

    function startLoadWatchdog() {
      if (loadTimer) clearTimeout(loadTimer);
      loadTimer = setTimeout(() => {
        api.showFallback("Sidan kan vara blockerad eller tar för lång tid att ladda i inbäddad ruta.");
      }, 3500);
    }

    iframe.addEventListener("load", () => {
      if (loadTimer) clearTimeout(loadTimer);
      loadTimer = null;
    });

    const api = {
      overlay,
      open(url, host) {
        currentUrl = url;
        currentHost = host || "";

        overlay.style.display = "block";
        document.documentElement.style.overflow = "hidden";
        subtitle.textContent = url;

        linkNewTab.href = url;

        setMode("iframe");
        iframe.src = url;
        startLoadWatchdog();
      },
      openFallback(url, host, message) {
        currentUrl = url;
        currentHost = host || "";

        overlay.style.display = "block";
        document.documentElement.style.overflow = "hidden";
        subtitle.textContent = url;

        linkNewTab.href = url;

        iframe.src = "about:blank";
        setMode("fallback");

        const reasonEl = fallback.querySelector("#modalReason");
        if (reasonEl && message) reasonEl.textContent = message;

        const openA = fallback.querySelector("#fallbackOpen");
        if (openA) openA.href = url;
      },
      showFallback(message) {
        iframe.src = "about:blank";
        setMode("fallback");

        const reasonEl = fallback.querySelector("#modalReason");
        if (reasonEl && message) reasonEl.textContent = message;

        const openA = fallback.querySelector("#fallbackOpen");
        if (openA) openA.href = currentUrl || "#";
      },
      close() {
        overlay.style.display = "none";
        document.documentElement.style.overflow = "";

        if (loadTimer) clearTimeout(loadTimer);
        loadTimer = null;

        iframe.src = "about:blank";
        currentUrl = "";
        currentHost = "";
        linkNewTab.href = "#";
        setMode("iframe");
      },
    };

    return api;

    function styleBtn(btn) {
      btn.style.border = "1px solid rgba(255,255,255,0.22)";
      btn.style.borderRadius = "10px";
      btn.style.padding = "8px 12px";
      btn.style.cursor = "pointer";
      btn.style.fontWeight = "800";
      btn.style.color = "#fff";
      btn.style.background = "rgba(0,0,0,0.08)";
    }

    function styleLinkAsBtn(a, primary) {
      a.style.display = "inline-block";
      a.style.border = "1px solid rgba(255,255,255,0.22)";
      a.style.borderRadius = "10px";
      a.style.padding = "8px 12px";
      a.style.fontWeight = "800";
      a.style.color = "#fff";
      a.style.textDecoration = "none";
      a.style.background = primary ? "rgba(0,0,0,0.18)" : "rgba(0,0,0,0.08)";
    }
  }
});