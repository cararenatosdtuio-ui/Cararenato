// Intentionally exposes no Node APIs to the renderer.
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.dataset.client = "desktop";
});