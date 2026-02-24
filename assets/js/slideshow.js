document.addEventListener("DOMContentLoaded", function () {
  const root = document.getElementById("slideshow");
  if (!root) return;

  const slides = Array.from(root.querySelectorAll(".slide"));
  const btnPrev = root.querySelector("[data-prev]");
  const btnNext = root.querySelector("[data-next]");
  const btnPlay = root.querySelector("[data-play]");
  const dots = Array.from(root.querySelectorAll(".dot"));

  if (slides.length === 0) return;

  let index = 0;
  let isPlaying = true;
  let timer = null;
  const intervalMs = 5000;

  function setActive(i) {
    index = (i + slides.length) % slides.length;

    slides.forEach((s, idx) => {
      const active = idx === index;
      s.classList.toggle("active", active);
      s.setAttribute("aria-hidden", active ? "false" : "true");
    });

    dots.forEach((d, idx) => {
      const active = idx === index;
      d.setAttribute("aria-current", active ? "true" : "false");
    });
  }

  function next() { setActive(index + 1); }
  function prev() { setActive(index - 1); }

  function stop() {
    isPlaying = false;
    if (timer) clearInterval(timer);
    timer = null;
    if (btnPlay) btnPlay.textContent = "Spela";
  }

  function play() {
    isPlaying = true;
    if (timer) clearInterval(timer);
    timer = setInterval(next, intervalMs);
    if (btnPlay) btnPlay.textContent = "Pausa";
  }

  function togglePlay() {
    if (isPlaying) stop();
    else play();
  }

  if (btnNext) btnNext.addEventListener("click", () => { next(); if (isPlaying) play(); });
  if (btnPrev) btnPrev.addEventListener("click", () => { prev(); if (isPlaying) play(); });
  if (btnPlay) btnPlay.addEventListener("click", togglePlay);

  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => {
      setActive(i);
      if (isPlaying) play();
    });
  });

  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); next(); if (isPlaying) play(); }
    if (e.key === "ArrowLeft")  { e.preventDefault(); prev(); if (isPlaying) play(); }
    if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); togglePlay(); }
  });

  setActive(0);
  play();

  root.addEventListener("mouseenter", () => stop());
  root.addEventListener("mouseleave", () => play());
});