(() => {
  const root = document.documentElement;
  root.classList.add("w-mod-js");
  if ("ontouchstart" in window) root.classList.add("w-mod-touch");

  for (const link of document.querySelectorAll(".navigation a[href]")) {
    // Compare without a trailing slash: the static copy serves pages at /about/.
    if (link.getAttribute("href").replace(/(.)\/$/, "$1") === location.pathname.replace(/(.)\/$/, "$1")) {
      link.classList.add("w--current");
      link.setAttribute("aria-current", "page");
    }
  }

  if (new URLSearchParams(location.search).get("e") === "1") {
    const passwordError = document.querySelector("[data-distil-password] .w-form-fail");
    if (passwordError) passwordError.style.display = "block";
  }

  if (window.gsap && window.ScrollTrigger && window.Lenis &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ autoRaf: false, lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  document.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.hasAttribute("data-distil-password")) {
      event.preventDefault();
      form.querySelector(".w-form-fail").style.display = "block";
      return;
    }
    if (!form.hasAttribute("data-distil-contact")) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const parent = form.closest(".w-form");
    const success = parent.querySelector(".w-form-done");
    const failure = parent.querySelector(".w-form-fail");
    const submit = form.querySelector('input[type="submit"]');
    const buttonLabel = submit.value;
    const fields = new FormData(form);
    submit.disabled = true;
    submit.value = submit.dataset.wait || buttonLabel;
    failure.style.display = "none";

    try {
      if (form.dataset.distilContact === "live") {
        const response = await fetch(form.action, { method: "POST", body: fields });
        if (!response.ok) throw new Error("Failed to save contact inquiry");
      }
      form.reset();
      form.style.display = "none";
      success.style.display = "block";
      success.setAttribute("tabindex", "-1");
      success.focus({ preventScroll: true });
    } catch {
      failure.style.display = "block";
      failure.setAttribute("tabindex", "-1");
      failure.focus({ preventScroll: true });
    } finally {
      submit.value = buttonLabel;
      submit.disabled = false;
    }
  }, true);
})();
