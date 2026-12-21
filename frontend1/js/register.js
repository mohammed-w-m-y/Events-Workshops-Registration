document.addEventListener("DOMContentLoaded", async () => {
  const select = document.querySelector("#event_id");
  const params = new URLSearchParams(location.search);
  try {
    const events = getList(await apiRequest("/events"));
    select.innerHTML = '<option value="">Choose an event</option>' + events.map(e => `<option value="${e.id}">${escapeHtml(e.title)} — ${formatDate(e.date)}</option>`).join("");
    if (params.get("event_id")) select.value = params.get("event_id");
  } catch(e) { showMessage("#register-message", e.message, "error"); }
  document.querySelector("#registration-form").addEventListener("submit", async e => {
    e.preventDefault(); hideMessage("#register-message");
    const name = document.querySelector("#name").value.trim();
    const email = document.querySelector("#email").value.trim();
    const university_id = document.querySelector("#university_id").value.trim();
    const event_id = Number(select.value);
    if (!/^\d+$/.test(university_id)) return showMessage("#register-message", "University ID must contain digits only.", "error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showMessage("#register-message", "Please enter a valid email.", "error");
    if (!event_id) return showMessage("#register-message", "Please select an event.", "error");
    try {
      const result = await apiRequest("/registrations", { method:"POST", body:JSON.stringify({ name,email,university_id,event_id }) });
      showMessage("#register-message", `Registration successful! Registration ID: ${result.registration_id || result.id || result.data?.id || "saved"}`);
      e.target.reset();
    } catch(err) { showMessage("#register-message", err.message, "error"); }
  });
});
