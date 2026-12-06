// Ask NobleSteed: a small assistant that answers the suggested questions in chat-data.js.
// Anything else returns an error state until a real answer service is connected.
//
// Two layouts, chosen when the chat opens and again if the window changes:
// - Wide landscape windows (1280px and up): a translucent sidebar on the right. The page
//   and its header narrow to make room, so nothing sits underneath the chat.
// - Phones, tablets and portrait screens: a full-screen chat view under the site header,
//   with a Back button. It adds a history entry, so the browser's back gesture closes it too.
(() => {
  const data = window.NOBLESERVE_CHAT;
  if (!data || document.querySelector(".ns-chat")) return;
  const html = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sideQuery = matchMedia("(min-width: 1280px) and (orientation: landscape)");
  const asked = new Set();
  let busy = false;
  let isOpen = false;
  let pushed = false;

  const mark = `<svg viewBox="128 262 116 104" aria-hidden="true"><path fill="currentColor" d="M136.914,312.466 L208.766,278.307 L235.857,278.307 L218.189,298.332 L166.361,319.534 L136.914,319.534 Z"/><path fill="currentColor" d="M136.914,327.779 L166.361,327.779 L218.189,311.288 L235.857,311.288 L208.766,348.981 L136.914,348.981 Z"/></svg>`;
  // The same drawn arrow the site's text links use.
  const arrow = `<svg class="ns-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
  const back = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`;
  const cross = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;

  const root = document.createElement("div");
  root.className = "ns-chat";
  root.innerHTML = `
    <button class="ns-chat_launcher" type="button" aria-expanded="false" aria-controls="ns-chat-panel">
      <span>Ask NobleSteed</span>${arrow}
    </button>
    <aside class="ns-chat_panel" id="ns-chat-panel" aria-label="Ask NobleSteed" data-lenis-prevent inert>
      <header class="ns-chat_head">
        <button class="ns-chat_back" type="button">${back}<span>Back</span></button>
        <span class="ns-chat_mark">${mark}</span>
        <h2 class="ns-chat_title">Ask NobleSteed</h2>
        <button class="ns-chat_close" type="button" aria-label="Close chat">${cross}</button>
      </header>
      <div class="ns-chat_log" role="log" aria-live="polite"></div>
      <form class="ns-chat_form">
        <input type="text" name="question" autocomplete="off" maxlength="300" placeholder="Ask a question" aria-label="Ask a question">
        <button type="submit" aria-label="Send">${arrow}</button>
      </form>
    </aside>`;
  document.body.append(root);

  const launcher = root.querySelector(".ns-chat_launcher");
  const panel = root.querySelector(".ns-chat_panel");
  const log = root.querySelector(".ns-chat_log");
  const form = root.querySelector(".ns-chat_form");
  const input = form.querySelector("input");
  const send = form.querySelector("button");
  const escape = (value) => value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // Scroll the conversation (never the page) so an element's top sits at the top of the log.
  const scrollTo = (el) => {
    const top = el.offsetTop - 24;
    log.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
  };
  const scrollToEnd = () => log.scrollTo({ top: log.scrollHeight, behavior: reduced ? "auto" : "smooth" });

  const bubble = (role, content) => {
    const el = document.createElement("div");
    el.className = `ns-chat_msg is-${role}`;
    el.innerHTML = content;
    log.append(el);
    return el;
  };

  // Suggested questions sit in the conversation, under the latest answer, so the whole
  // exchange scrolls as one column.
  const renderSuggestions = () => {
    log.querySelector(".ns-chat_suggest")?.remove();
    const open = data.questions.filter((item) => !asked.has(item.q));
    const list = open.length ? open : data.questions;
    const group = document.createElement("div");
    group.className = "ns-chat_suggest";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Suggested questions");
    group.innerHTML = list.map((item) => `<button type="button" class="ns-chat_chip"><span>${escape(item.q)}</span>${arrow}</button>`).join("");
    log.append(group);
  };

  const setBusy = (value) => {
    busy = value;
    input.disabled = value;
    send.disabled = value;
    for (const chip of log.querySelectorAll(".ns-chat_chip")) chip.disabled = value;
  };

  const ask = (question) => {
    const text = question.trim();
    if (busy || !text) return;
    const match = data.questions.find((item) => item.q.toLowerCase() === text.toLowerCase());
    log.querySelector(".ns-chat_suggest")?.remove();
    const asking = bubble("user", escape(text));
    setBusy(true);
    const thinking = bubble("bot", `<span class="ns-chat_thinking">Thinking<span class="ns-chat_dots" aria-hidden="true"><i></i><i></i><i></i></span></span>`);
    thinking.setAttribute("aria-label", "Thinking");
    scrollToEnd();
    const delay = reduced ? 700 : 1400 + Math.random() * 900;
    window.setTimeout(() => {
      thinking.remove();
      if (match) {
        asked.add(match.q);
        const image = match.image ? `<img class="ns-chat_image" src="${match.image.src}" alt="${escape(match.image.alt)}" width="720" height="480" decoding="async">` : "";
        bubble("bot", `${image}<p>${escape(match.a)}</p>${match.link ? `<a class="ns-chat_link" href="${match.link.href}">${escape(match.link.label)}${arrow}</a>` : ""}`);
      } else {
        bubble("bot is-error", `<p>Something went wrong. Please try one of the suggested questions, or <a href="/nobleserve-redesign/contact">contact our team</a>.</p>`);
      }
      renderSuggestions();
      setBusy(false);
      // Keep the question and the start of its answer in view; the suggestions follow below.
      scrollTo(asking);
      if (matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true });
    }, delay);
  };

  /* ------------------------------------------------------------ layout */

  const mode = () => (sideQuery.matches ? "side" : "page");
  const headerBottom = () => {
    const bar = document.querySelector(".navigation .navigation_content") || document.querySelector(".navigation");
    return bar ? Math.round(bar.getBoundingClientRect().bottom) : 72;
  };
  const applyMode = () => {
    html.dataset.chat = mode();
    html.style.setProperty("--ns-chat-top", `${headerBottom() + 8}px`);
    if (html.dataset.chat === "page") {
      window.lenis?.stop?.();
      if (!pushed) { history.pushState({ nsChat: true }, ""); pushed = true; }
    } else {
      window.lenis?.start?.();
    }
  };
  // The page changes width when the sidebar opens or closes; let the template's sliders and
  // scroll effects measure again once the change has finished.
  const remeasure = () => window.setTimeout(() => window.dispatchEvent(new Event("resize")), reduced ? 0 : 480);

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    applyMode();
    void panel.offsetWidth; // start the slide-in from the closed position
    html.classList.add("ns-chat-open");
    panel.inert = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!log.children.length) {
      bubble("bot", "<p>Hi. I can answer a few common questions about NobleServe. Pick one below to start.</p>");
      renderSuggestions();
    }
    if (html.dataset.chat === "side") remeasure();
    window.setTimeout(() => (matchMedia("(hover: hover)").matches ? input : panel.querySelector(".ns-chat_back")).focus({ preventScroll: true }), 50);
  };
  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    const wasSide = html.dataset.chat === "side";
    html.classList.remove("ns-chat-open");
    panel.inert = true;
    launcher.setAttribute("aria-expanded", "false");
    window.lenis?.start?.();
    if (wasSide) remeasure();
    launcher.focus({ preventScroll: true });
  };
  // Back (button, Escape or the browser) leaves the chat view the way a page would.
  const leave = () => {
    if (pushed) history.back();
    else close();
  };
  addEventListener("popstate", () => {
    if (!pushed) return;
    pushed = false;
    close();
  });
  // The closed panel already sits in the layout it will open in, so opening animates.
  html.dataset.chat = mode();
  sideQuery.addEventListener("change", () => { if (isOpen) { applyMode(); remeasure(); } else html.dataset.chat = mode(); });
  addEventListener("resize", () => { if (isOpen) html.style.setProperty("--ns-chat-top", `${headerBottom() + 8}px`); }, { passive: true });

  // On the home page the button would sit on top of the hero's case-study card,
  // so it appears once the visitor starts scrolling. Other pages show it at once.
  const hero = document.querySelector(".section.hero .hero-a_image-column");
  const reveal = () => { root.dataset.ready = String(!hero || scrollY > 160); };
  reveal();
  addEventListener("scroll", reveal, { passive: true });

  launcher.addEventListener("click", () => (isOpen ? leave() : open()));
  root.querySelector(".ns-chat_close").addEventListener("click", leave);
  root.querySelector(".ns-chat_back").addEventListener("click", leave);
  root.addEventListener("keydown", (event) => { if (event.key === "Escape" && isOpen) leave(); });
  log.addEventListener("click", (event) => {
    const chip = event.target.closest(".ns-chat_chip");
    if (chip && !chip.disabled) ask(chip.querySelector("span").textContent);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value;
    input.value = "";
    ask(question);
  });
})();
