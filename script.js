const menu = document.querySelector(".menu");
const links = document.querySelector("nav");
const mobile = matchMedia("(max-width: 768px)");

function toggle(open = false) {
  links.hidden = mobile.matches && !open;
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}
toggle();
mobile.addListener(() => toggle());
menu.onclick = () => {
  toggle(links.hidden);
  if (!links.hidden) links.querySelector("a").focus();
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mobile.matches && !links.hidden) {
    toggle();
    menu.focus();
  }
});
document.addEventListener("click", event => {
  if (!menu.contains(event.target) && mobile.matches) toggle();
});
document.querySelector("header").addEventListener("focusout", event => {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) toggle();
});

// TEMP Local preview. No enquiry is transmitted or stored.
const form = document.querySelector("form");
const { format, organiser, email, date } = form.elements;
const description = form.elements.namedItem("event");
const draft = document.querySelector(".draft");
const download = document.querySelector("#download");
const now = new Date();
date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function clearDraft() {
  draft.hidden = true;
  if (download.hasAttribute("href")) URL.revokeObjectURL(download.href);
  download.removeAttribute("href");
}
document.querySelectorAll("[data-choice]").forEach(link => {
  link.onclick = () => {
    format.value = link.dataset.choice;
    clearDraft();
  };
});
form.oninput = () => {
  clearDraft();
  description.setCustomValidity(description.value.trim() ? "" : "Please describe your event.");
};
form.onsubmit = event => {
  event.preventDefault();
  clearDraft();
  const brief = [
    format.selectedOptions[0].textContent,
    date.value || "Date to be confirmed",
    organiser.value.trim() + " · " + email.value,
    "",
    description.value.trim()
  ].join("\n");
  document.querySelector("#brief").textContent = brief;
  download.href = URL.createObjectURL(new Blob([brief], {type:"text/plain;charset=utf-8"}));
  draft.hidden = false;
  draft.querySelector("h3").focus();
  draft.scrollIntoView({block:"nearest"});
};

// TEMP Local book order preview. No payment or submission.
const order = document.querySelector('[aria-labelledby="order-title"]');
const copies = order.querySelector("#copies");
const bookTitle = order.querySelector("#order-title");
document.querySelectorAll("[data-book]").forEach(button => {
  button.onclick = () => {
    bookTitle.textContent = button.closest("article").querySelector("h3").textContent;
    copies.value = "1";
    order.showModal();
  };
});
order.querySelector(".dismiss").onclick = () => order.close();
order.querySelector("#save-order").onclick = () => {
  if (!copies.reportValidity()) return;
  const text = ["Draft only — no order placed", bookTitle.textContent, "Nora Venn",
    "Hardcover copies: " + copies.valueAsNumber].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
  link.download = bookTitle.textContent + " - draft.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

const reader = document.querySelector(".reader");
reader.querySelector(".dismiss").onclick = () => reader.close();
document.querySelectorAll("[data-excerpt]").forEach(button => {
  button.onclick = () => {
    reader.querySelector("h2").textContent = button.closest("article").querySelector("h3").textContent;
    reader.querySelectorAll("article").forEach(article => {
      article.hidden = article.id !== "read-" + button.dataset.excerpt;
    });
    reader.showModal();
    reader.scrollTop = 0;
  };
});

const rows = [...document.querySelectorAll(".programme")];
const scenes = [...document.querySelectorAll(".scene")];
function preview(index) {
  scenes.forEach((image, i) => {
    image.classList.toggle("current", index === i);
    image.setAttribute("aria-hidden", String(index !== i));
  });
}
function restorePreview() {
  preview(rows.length - 1);
}
rows.forEach((row, i) => {
  row.addEventListener("pointerenter", () => preview(i));
  row.addEventListener("focusin", () => preview(i));
});
const choices = document.querySelector(".choices");
choices.addEventListener("pointerleave", restorePreview);
choices.addEventListener("focusout", event => {
  if (!choices.contains(event.relatedTarget)) restorePreview();
});
restorePreview();

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

function setupVote(demo) {
  const controls = demo.querySelector(".vote-controls");
  const chart = demo.querySelector(".vote-chart");
  const svg = chart.querySelector("svg");
  if (!svg.createSVGPoint || !window.CSS || !CSS.supports("--vote", "1") || !CSS.supports("display", "grid")) return;
  const count = chart.querySelector(".vote-count");
  const concerns = chart.querySelector(".vote-concerns");
  const total = Number(count.textContent);
  const ready = total - Number(concerns.querySelector("strong").textContent);
  const lines = Array.from({length: total}, () => {
    const group = document.createElementNS(svg.namespaceURI, "g");
    const path = document.createElementNS(svg.namespaceURI, "path");
    const dot = document.createElementNS(svg.namespaceURI, "circle");
    dot.setAttribute("cx", 512);
    dot.setAttribute("r", 5);
    group.append(path, dot);
    svg.append(group);
    return {group, path, dot};
  });

  // Keep the ten starting points fixed while the ends split into two votes.
  let split = 0;
  let frame;
  function draw(progress) {
    split = progress;
    lines.forEach(({path, dot}, i) => {
      const start = 40 + i * 18;
      const end = 60 + i * 17 + split * (i < ready ? -30 : 53);
      path.setAttribute("d", `M0 ${start} C105 ${start} 148 ${start + 76} 240 ${start + 50} S400 ${end} 512 ${end}`);
      dot.setAttribute("cy", end);
    });
  }
  controls.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      const isPrivate = button.dataset.vote === "private";
      controls.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      count.textContent = isPrivate ? ready : total;
      concerns.hidden = !isPrivate;
      lines.forEach(({group}, i) => group.classList.toggle("diverging", isPrivate && i >= ready));

      cancelAnimationFrame(frame);
      const from = split;
      const target = isPrivate ? 1 : 0;
      const start = performance.now();
      const duration = parseFloat(getComputedStyle(demo).getPropertyValue("--reveal"));
      function animate(time) {
        const t = reduceMotion.matches || !duration ? 1 : Math.max(0, Math.min(1, (time - start) / duration));
        draw(from + (target - from) * (1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(animate);
      }
      animate(start);
    });
  });
  draw(0);
  demo.querySelector(".vote-summary").hidden = true;
  controls.hidden = false;
  chart.hidden = false;
  demo.querySelector(".note").hidden = false;
}
document.querySelectorAll(".vote-demo").forEach(setupVote);

if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    document.querySelectorAll(".achievements strong").forEach(number => {
      const end = Number(number.textContent);
      number.parentElement.setAttribute("aria-label", number.parentElement.textContent);
      const start = performance.now();
      function count(time) {
        const progress = reduceMotion.matches ? 1 : Math.min(1, Math.max(0, time - start) / 850);
        number.textContent = Math.round(end * (1 - (1 - progress) ** 3));
        if (progress < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    });
  }, {threshold:0.35});
  observer.observe(document.querySelector(".achievements"));
}
