document.addEventListener("DOMContentLoaded", async () => {
  const id = new URLSearchParams(location.search).get("id");
  const box = document.querySelector("#event-detail");
  if (!id) { box.innerHTML = '<p class="notice error">Missing event id in URL.</p>'; return; }
  try {
    const result = await apiRequest(`/events/${encodeURIComponent(id)}`);
    const ev = result.data || result.event || result;
    box.innerHTML = `<div class="detail-layout"><div><span class="badge">${escapeHtml(ev.type || "event")}</span>
      <h1>${escapeHtml(ev.title)}</h1><p>${escapeHtml(ev.description || "Event description coming soon.")}</p>
      ${ev.image_url || ev.image ? `<img src="${escapeHtml(ev.image_url || ev.image)}" alt="Event image">` : ""}
      <div class="meta"><span>📅 ${formatDate(ev.date)}</span><span>🕒 ${escapeHtml(ev.time || "TBA")}</span><span>📍 ${escapeHtml(ev.location || "TBA")}</span></div>
      <p>Capacity: ${escapeHtml(ev.capacity ?? "Not specified")}</p><p>Price: ${escapeHtml(ev.price ?? "Free")}</p></div>
      <aside class="panel"><h2>Join this event</h2><p>Complete the registration form to reserve your place.</p>
      <a class="btn" href="register.html?event_id=${ev.id}">Register now</a></aside></div>`;
  } catch(e) { showMessage("#detail-message", e.message, "error"); }
});
