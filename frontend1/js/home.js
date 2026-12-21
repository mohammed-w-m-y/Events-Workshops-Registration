document.addEventListener("DOMContentLoaded", async () => {
  const box = document.querySelector("#latest-events");
  try {
    const events = getList(await apiRequest("/events"));
    box.innerHTML = events.slice(0,3).map(eventCard).join("") || '<p class="empty">No events available yet.</p>';
    startCountdowns();
  } catch (e) { showMessage("#home-message", e.message, "error"); }
});
