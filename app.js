(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const sidebar = $("#sidebar");
  const menu = $("#mobileMenu");
  const search = $("#globalSearch");
  const section = $("#currentSection");
  const toast = $("#toast");
  const labels = {
    home: "둘러보기", popular: "인기 게임", new: "새로 나온 게임",
    categories: "카테고리", friends: "친구", groups: "그룹",
    messages: "메시지", market: "마켓플레이스",
    inventory: "인벤토리", wallet: "지갑"
  };
  let toastTimer;
  function notify(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }
  $$(".nav-link[data-view]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      const view = link.dataset.view;
      $$(".nav-link").forEach(item => item.classList.remove("active"));
      link.classList.add("active");
      if (section) section.textContent = labels[view] || "둘러보기";
      if (view !== "home" && view !== "popular" && view !== "new" && view !== "categories") {
        notify("이 기능은 새 플랫폼 백엔드 연결 단계에서 활성화됩니다.");
      } else if (view === "popular" || view === "new") {
        $("#popular")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (view === "categories") {
        $("#categories")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      sidebar?.classList.remove("open");
    });
  });
  menu?.addEventListener("click", () => sidebar?.classList.toggle("open"));
  document.addEventListener("click", event => {
    if (window.innerWidth <= 760 && sidebar?.classList.contains("open") &&
        !sidebar.contains(event.target) && !menu?.contains(event.target)) {
      sidebar.classList.remove("open");
    }
  });
  search?.addEventListener("input", () => {
    const query = search.value.trim().toLocaleLowerCase();
    let shown = 0;
    $$(".game-card").forEach(card => {
      const match = !query || card.textContent.toLocaleLowerCase().includes(query);
      card.hidden = !match;
      if (match) shown++;
    });
    if (query && shown === 0) notify("일치하는 샘플 게임이 없습니다. 실제 게임 검색은 서버 연결 후 제공됩니다.");
  });
  search?.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search.focus();
    }
    if (event.key === "Escape") {
      search.value = "";
      search.dispatchEvent(new Event("input"));
      search.blur();
    }
  });
  $(".billing-option").forEach(button => button.addEventListener("click", () => {\n    const mode = button.dataset.billing;\n    $(".billing-option").forEach(item => item.classList.toggle("active", item === button));\n    $(".price-line strong").forEach(price => { price.textContent = "₩" + Number(price.dataset[mode]).toLocaleString("ko-KR"); });\n    $(".price-period").forEach(period => { period.textContent = mode === "life" ? "/ 평생" : "/ 월"; });\n  }));\n  document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search?.focus();
    }
  });
})();