// Accessible category filter for verified anchors on /directory/.
(() => {
  const buttons = Array.from(document.querySelectorAll("button[data-anchor-filter]"));
  const items = Array.from(document.querySelectorAll("[data-anchor-kind]"));
  const statusEl = document.querySelector("[data-filter-status]");

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const selected = button.getAttribute("data-anchor-filter") || "all";
      let visible = 0;
      for (const btn of buttons) {
        btn.setAttribute("aria-pressed", btn === button ? "true" : "false");
      }
      for (const item of items) {
        const kind = item.getAttribute("data-anchor-kind");
        const show = selected === "all" || kind === selected;
        if (show) {
          item.removeAttribute("hidden");
          visible += 1;
        } else {
          item.setAttribute("hidden", "");
        }
      }
      if (statusEl) {
        statusEl.textContent = `Showing ${visible} verified ${visible === 1 ? "anchor" : "anchors"}.`;
      }
    });
  }
})();
