// Speelt de video pas af na een klik, zodat YouTube tot dan niets laadt.
const player = document.getElementById("player");
if (player) {
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-at]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${player.dataset.id}?autoplay=1&rel=0&start=${link.dataset.at}`;
    frame.title = player.dataset.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    player.replaceChildren(frame);
    player.scrollIntoView({ block: "center" });
    frame.focus({ preventScroll: true });
  });
}

// Routes tekenen zich zodra de kaart in beeld komt.
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("waiting");
      seen.unobserve(target);
    }
  }, { threshold: 0.35 });
  for (const map of document.querySelectorAll(".map")) {
    map.classList.add("waiting");
    seen.observe(map);
  }
}
