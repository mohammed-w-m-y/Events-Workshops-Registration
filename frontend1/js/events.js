document.addEventListener("DOMContentLoaded", async () => {
  const box = document.querySelector("#events-list");
  const search = document.querySelector("#search");
  const type = document.querySelector("#type-filter");
  const date = document.querySelector("#date-filter");
  let allEvents = [];
  try { allEvents = getList(await apiRequest("/events")); render(); }
  catch(e) { showMessage("#events-message", e.message, "error"); }
  function render() {
    const q = search.value.toLowerCase();
    const filtered = allEvents.filter(ev =>
      (!q || `${ev.title} ${ev.description || ""} ${ev.location || ""}`.toLowerCase().includes(q)) &&
      (!type.value || (ev.type || "").toLowerCase() === type.value) &&
      (!date.value || String(ev.date).slice(0,10) >= date.value));
    box.innerHTML = filtered.map(eventCard).join("") || '<p class="empty">No matching events.</p>';
    startCountdowns();
  }
  [search,type,date].forEach(el => el.addEventListener("input", render));
});
