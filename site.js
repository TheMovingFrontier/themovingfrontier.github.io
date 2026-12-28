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

// De stoet trekt in een lange lus over de heuvels. Elke figuur schuift per beeld precies zo ver op als de voet die op de grond staat.
// Tot de beelden er zijn, en bij minder beweging of databesparing, blijft het stilstaande beeld staan.
// Het kenmerk achter site.js?v= geldt ook voor deze beelden, zodat ze na een update samen vernieuwen.
const script = new URL(document.currentScript.src);
const asset = (name) => new URL(`assets/${name}${script.search}`, script);
let company;
const loadCompany = () => company ??= fetch(asset("caravan.json")).then((r) => r.json()).then(async (plan) => {
  const images = await Promise.all(plan.sheets.map(async ({ id }) => {
    const image = new Image();
    image.src = asset(`walk-${id}.webp`);
    await image.decode();
    return image;
  }));
  return { ...plan, images };
});

function march(strip, { width, height, hills, foot, fps, step, scale, sheets, line, images }) {
  const picture = strip.firstElementChild;
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");
  const ground = (x) => hills.base - Math.sin((x / width) * Math.PI * 2 * hills.waves) * hills.rise;
  let tick = 0;
  const draw = () => {
    const k = canvas.height / height;
    const wide = canvas.width / k;
    pen.setTransform(k, 0, 0, k, 0, 0);
    pen.clearRect(0, 0, wide, height);
    // Rechts uitgelijnd, zoals het stilstaande beeld.
    pen.translate(wide - width, 0);
    pen.fillStyle = hills.color;
    pen.beginPath();
    pen.moveTo(width, height);
    for (let x = width; x > width - wide - 40; x -= 40) pen.lineTo(x, ground(x));
    pen.lineTo(width - wide - 40, height);
    pen.fill();
    for (const [sheet, start] of line) {
      const { frames, columns, width: w, height: h, left, up } = sheets[sheet];
      const frame = tick % frames;
      // Een figuur die rechts uit beeld loopt, komt links weer binnen; de marge laat hem eerst helemaal verdwijnen.
      for (let x = (start + tick * step) % width + width; x > -wide; x -= width) {
        if (x - left * scale > width || x + (w - left) * scale < width - wide) continue;
        pen.drawImage(images[sheet], (frame % columns) * w, Math.floor(frame / columns) * h, w, h, x - left * scale, ground(x) + foot - up * scale, w * scale, h * scale);
      }
    }
  };
  new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(strip.clientWidth * ratio);
    canvas.height = Math.round(strip.clientHeight * ratio);
    draw();
  }).observe(strip);
  picture.style.background = "none";
  picture.append(canvas);

  let [paused, visible, last, request] = [false, false, 0, 0];
  const run = (now) => {
    request = requestAnimationFrame(run);
    const due = Math.floor((now - last) * fps / 1000);
    if (!due) return;
    // Na een onderbreking gaat de stoet verder waar hij was.
    last = due > fps ? now : last + due * 1000 / fps;
    tick += due > fps ? 1 : due;
    draw();
  };
  const update = () => {
    cancelAnimationFrame(request);
    if (paused || !visible) return;
    last = performance.now();
    request = requestAnimationFrame(run);
  };
  const button = document.createElement("button");
  button.type = "button";
  const label = () => { button.textContent = paused ? "Play" : "Pause"; button.setAttribute("aria-label", `${button.textContent} the caravan animation`); };
  label();
  button.addEventListener("click", () => {
    paused = !paused;
    label();
    update();
  });
  strip.append(button);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(strip);
}

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData) {
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      loadCompany().then((plan) => march(target, plan)).catch(() => {});
    }
  }, { rootMargin: "200px" });
  addEventListener("load", () => document.querySelectorAll(".caravan").forEach((strip) => near.observe(strip)));
}
