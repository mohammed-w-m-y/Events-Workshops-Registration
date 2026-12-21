document.addEventListener("DOMContentLoaded", () => {
  document.querySelector("#contact-form").addEventListener("submit", async e => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try { await apiRequest("/messages",{method:"POST",body:JSON.stringify(body)}); showMessage("#contact-message","Message sent successfully!"); e.target.reset(); }
    catch(err) { showMessage("#contact-message",err.message,"error"); }
  });
});
