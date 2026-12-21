document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.querySelector("#admin-login-form");
    const loginSection = document.querySelector("#login-section");
    const adminApp = document.querySelector("#admin-app");
    const logoutBtn = document.querySelector("#logout-btn");
    const messageBox = document.querySelector("#admin-message");

    // Check saved login
    checkAdminLogin();

    // Admin Login
    loginForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const body = Object.fromEntries(
            new FormData(loginForm).entries()
        );

        try {

            const result = await apiRequest("/auth/login", {
                method: "POST",
                body: JSON.stringify(body)
            });

            if (!result.token || !result.user) {
                throw new Error("Invalid login response.");
            }

            if (result.user.role !== "admin") {

                localStorage.removeItem("token");
                localStorage.removeItem("adminUser");

                throw new Error(
                    "Access denied. Admin account required."
                );
            }

            localStorage.setItem("token", result.token);

            localStorage.setItem(
                "adminUser",
                JSON.stringify(result.user)
            );

            loginForm.reset();

            showAdminPanel();

            showMessage(
                "#admin-message",
                "Login successful."
            );

            loadStats();
            loadEvents();

        } catch (err) {

            showMessage(
                "#admin-message",
                err.message,
                "error"
            );

        }

    });

    // Logout
    logoutBtn.addEventListener("click", () => {

        localStorage.removeItem("token");
        localStorage.removeItem("adminUser");

        adminApp.hidden = true;
        loginSection.hidden = false;
        logoutBtn.hidden = true;

        showMessage(
            "#admin-message",
            "You have been logged out."
        );

    });

    // Admin Navigation
    document.querySelectorAll("[data-tab]").forEach(btn => {

        btn.addEventListener("click", () => {

            document.querySelectorAll(".admin-section")
                .forEach(section => {
                    section.classList.remove("active");
                });

            const target = document.querySelector(
                `#section-${btn.dataset.tab}`
            );

            if (target) {
                target.classList.add("active");
            }

            hideMessage("#admin-message");

            if (btn.dataset.tab === "dashboard") {
                loadStats();
            }

            if (btn.dataset.tab === "events") {
                loadEvents();
            }

            if (btn.dataset.tab === "registrations") {
                loadRegistrations();
            }

            if (btn.dataset.tab === "attendees") {
                loadAttendees();
            }

            if (btn.dataset.tab === "messages") {
                loadMessages();
            }

        });

    });

    // Registration Status Filter
    document.querySelector("#reg-status")
        .addEventListener("change", loadRegistrations);

    // Attendee Search
    const attendeeSearch = document.querySelector("#attendee-search");
    const clearAttendeeSearch = document.querySelector("#clear-attendee-search");

    if (attendeeSearch) {
        attendeeSearch.addEventListener("input", () => {
            renderAttendees(attendeesCache, attendeeSearch.value);
        });
    }

    if (clearAttendeeSearch) {
        clearAttendeeSearch.addEventListener("click", () => {
            attendeeSearch.value = "";
            renderAttendees(attendeesCache, "");
        });
    }

    // Attendee Form
    const attendeeForm = document.querySelector("#attendee-form");

    attendeeForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const body = Object.fromEntries(
            new FormData(attendeeForm).entries()
        );

        const id = body.id;

        delete body.id;

        if (!/^\d+$/.test(String(body.university_id))) {

            showMessage(
                "#admin-message",
                "University ID must contain digits only.",
                "error"
            );

            return;
        }

        try {

            await apiRequest(
                id ? `/attendees/${id}` : "/attendees",
                {
                    method: id ? "PUT" : "POST",
                    body: JSON.stringify(body)
                }
            );

            showMessage(
                "#admin-message",
                "Attendee saved successfully."
            );

            attendeeForm.reset();

            loadAttendees();

        } catch (err) {

            showMessage(
                "#admin-message",
                err.message,
                "error"
            );

        }

    });

    // Clear attendee form after reset
    attendeeForm.addEventListener("reset", () => {

        setTimeout(() => {
            attendeeForm.elements.id.value = "";
        }, 0);

    });

    // Event Form
    const eventForm = document.querySelector("#event-form");

    eventForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const body = Object.fromEntries(
            new FormData(eventForm).entries()
        );

        ["capacity", "price", "category_id"].forEach(key => {

            if (body[key] !== "") {
                body[key] = Number(body[key]);
            } else {
                delete body[key];
            }

        });

        const id = body.id;

        delete body.id;

        try {

            await apiRequest(
                id ? `/events/${id}` : "/events",
                {
                    method: id ? "PUT" : "POST",
                    body: JSON.stringify(body)
                }
            );

            showMessage(
                "#admin-message",
                "Event saved successfully."
            );

            eventForm.reset();

            loadEvents();

        } catch (err) {

            showMessage(
                "#admin-message",
                err.message,
                "error"
            );

        }

    });

    eventForm.addEventListener("reset", () => {

        setTimeout(() => {
            eventForm.elements.id.value = "";
        }, 0);

    });

});


// Check Admin Login
function checkAdminLogin() {

    const token = localStorage.getItem("token");
    const adminUser = localStorage.getItem("adminUser");

    if (!token || !adminUser) {
        showLoginPanel();
        return;
    }

    try {

        const user = JSON.parse(adminUser);

        if (user.role !== "admin") {

            localStorage.removeItem("token");
            localStorage.removeItem("adminUser");

            showLoginPanel();

            return;
        }

        showAdminPanel();

        loadStats();
        loadEvents();

    } catch (err) {

        localStorage.removeItem("token");
        localStorage.removeItem("adminUser");

        showLoginPanel();

    }

}


// Show Login
function showLoginPanel() {

    document.querySelector("#login-section").hidden = false;
    document.querySelector("#admin-app").hidden = true;
    document.querySelector("#logout-btn").hidden = true;

}


// Show Admin
function showAdminPanel() {

    document.querySelector("#login-section").hidden = true;
    document.querySelector("#admin-app").hidden = false;
    document.querySelector("#logout-btn").hidden = false;

}


// Dashboard
async function loadStats() {

    try {

        const result = await apiRequest("/stats");

        const stats = result.data || result;

        document.querySelector("#stats-box").innerHTML =
            Object.entries(stats)
                .map(([key, value]) => {

                    return `
                        <div class="stat">
                            <span>${escapeHtml(
                                key.replace(/_/g, " ")
                            )}</span>

                            <strong>${escapeHtml(value)}</strong>
                        </div>
                    `;

                })
                .join("");

        const registrations = getList(
            await apiRequest("/registrations")
        );

        document.querySelector("#latest-regs").innerHTML =
            registrations.slice(0, 5)
                .map(reg => {

                    return `
                        <tr>
                            <td>${reg.id}</td>
                            <td>${escapeHtml(
                                reg.attendee_name || reg.name || ""
                            )}</td>
                            <td>${escapeHtml(
                                reg.event_title || ""
                            )}</td>
                            <td>${escapeHtml(
                                reg.status || ""
                            )}</td>
                        </tr>
                    `;

                })
                .join("");

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Load Events
async function loadEvents() {

    try {

        const list = getList(
            await apiRequest("/events")
        );

        document.querySelector("#admin-events").innerHTML =
            list.map(event => {

                return `
                    <tr>
                        <td>${event.id}</td>
                        <td>${escapeHtml(event.title)}</td>
                        <td>${escapeHtml(event.type || "")}</td>
                        <td>${formatDate(event.date)}</td>

                        <td class="actions">

                            <button
                                class="btn small"
                                onclick="editEvent(${event.id})"
                            >
                                Edit
                            </button>

                            <button
                                class="btn danger small"
                                onclick="deleteEvent(${event.id})"
                            >
                                Delete
                            </button>

                        </td>
                    </tr>
                `;

            }).join("");

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Edit Event
async function editEvent(id) {

    try {

        const result = await apiRequest(`/events/${id}`);

        const event = result.data || result.event || result;

        const form = document.querySelector("#event-form");

        Object.keys(event).forEach(key => {

            if (form.elements[key]) {
                form.elements[key].value = event[key] ?? "";
            }

        });

        document.querySelector("#section-events")
            .classList.add("active");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Delete Event
async function deleteEvent(id) {

    if (!confirm("Delete this event?")) {
        return;
    }

    try {

        await apiRequest(`/events/${id}`, {
            method: "DELETE"
        });

        showMessage(
            "#admin-message",
            "Event deleted successfully."
        );

        loadEvents();

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Load Registrations
async function loadRegistrations() {

    try {

        const status = document.querySelector("#reg-status").value;

        const url = status
            ? `/registrations?status=${encodeURIComponent(status)}`
            : "/registrations";

        const list = getList(await apiRequest(url));

        document.querySelector("#admin-regs").innerHTML =
            list.map(reg => {

                const attended = reg.status === "attended";

                return `
                    <tr>

                        <td>${reg.id}</td>

                        <td>${escapeHtml(
                            reg.attendee_name || reg.name || ""
                        )}</td>

                        <td>${escapeHtml(
                            reg.event_title || reg.event_id
                        )}</td>

                        <td>${escapeHtml(reg.status)}</td>

                        <td>
                            <label>
                                <input
                                    type="checkbox"
                                    ${attended ? "checked" : ""}
                                    ${reg.status === "cancelled" ? "disabled" : ""}
                                    onchange="toggleAttendance(${reg.id}, this.checked)"
                                >
                                Attended
                            </label>
                        </td>

                        <td class="actions">

                            <select
                                onchange="changeStatus(${reg.id}, this.value)"
                            >

                                <option
                                    value="registered"
                                    ${reg.status === "registered" ? "selected" : ""}
                                >
                                    Registered
                                </option>

                                <option
                                    value="attended"
                                    ${reg.status === "attended" ? "selected" : ""}
                                >
                                    Attended
                                </option>

                                <option
                                    value="cancelled"
                                    ${reg.status === "cancelled" ? "selected" : ""}
                                >
                                    Cancelled
                                </option>

                            </select>

                            <button
                                class="btn danger small"
                                onclick="deleteRegistration(${reg.id})"
                            >
                                Delete
                            </button>

                        </td>

                    </tr>
                `;

            }).join("");

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Attendance Checkbox
async function toggleAttendance(id, checked) {

    const status = checked ? "attended" : "registered";

    await changeStatus(id, status);

}


// Change Registration Status
async function changeStatus(id, status) {

    try {

        await apiRequest(`/registrations/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        showMessage(
            "#admin-message",
            "Registration status updated."
        );

        loadRegistrations();
        loadStats();

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

        loadRegistrations();

    }

}


// Delete Registration
async function deleteRegistration(id) {

    if (!confirm("Delete this registration?")) {
        return;
    }

    try {

        await apiRequest(`/registrations/${id}`, {
            method: "DELETE"
        });

        showMessage(
            "#admin-message",
            "Registration deleted."
        );

        loadRegistrations();
        loadStats();

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}

// Keep the attendees loaded from the API so searching filters locally.
let attendeesCache = [];

function renderAttendees(list, searchText = "") {

    const search = String(searchText || "").trim().toLowerCase();

    const filtered = list.filter(attendee => {

        const name = String(attendee.name || "").toLowerCase();
        const email = String(attendee.email || "").toLowerCase();
        const universityId = String(attendee.university_id || "").toLowerCase();

        return !search ||
            name.includes(search) ||
            email.includes(search) ||
            universityId.includes(search);
    });

    const tbody = document.querySelector("#admin-attendees");

    if (!tbody) {
        return;
    }

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5">No attendees found matching your search.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered.map(attendee => {

        return `
            <tr>
                <td>${escapeHtml(attendee.id)}</td>
                <td>${escapeHtml(attendee.name || "")}</td>
                <td>${escapeHtml(attendee.email || "")}</td>
                <td>${escapeHtml(attendee.university_id || "")}</td>

                <td class="actions">

                    <button
                        class="btn small edit-attendee-btn"
                        data-id="${escapeHtml(attendee.id)}"
                    >
                        Edit
                    </button>

                    <button
                        class="btn danger small"
                        onclick="deleteAttendee(${Number(attendee.id)})"
                    >
                        Delete
                    </button>

                </td>
            </tr>
        `;

    }).join("");

    tbody.querySelectorAll(".edit-attendee-btn").forEach(button => {

        button.addEventListener("click", () => {

            const attendee = filtered.find(
                item => String(item.id) === button.dataset.id
            );

            if (attendee) {
                editAttendee(
                    attendee.id,
                    attendee.name,
                    attendee.email,
                    attendee.university_id
                );
            }

        });

    });
}

async function loadAttendees() {

    try {

        const list = getList(
            await apiRequest("/attendees")
        );

        attendeesCache = list;

        const searchInput = document.querySelector("#attendee-search");
        renderAttendees(list, searchInput ? searchInput.value : "");

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Edit Attendee
function editAttendee(id, name, email, universityId) {

    const form = document.querySelector("#attendee-form");

    form.elements.id.value = id;
    form.elements.name.value = name;
    form.elements.email.value = email;
    form.elements.university_id.value = universityId;

    document.querySelector("#section-attendees")
        .classList.add("active");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// Delete Attendee
async function deleteAttendee(id) {

    if (!confirm("Delete this attendee?")) {
        return;
    }

    try {

        await apiRequest(`/attendees/${id}`, {
            method: "DELETE"
        });

        showMessage(
            "#admin-message",
            "Attendee deleted successfully."
        );

        loadAttendees();

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Load Messages
async function loadMessages() {

    try {

        const list = getList(
            await apiRequest("/messages")
        );

        document.querySelector("#admin-messages").innerHTML =
            list.map(message => {

                return `
                    <div class="panel">

                        <strong>
                            ${escapeHtml(message.name)}
                            (${escapeHtml(message.email)})
                        </strong>

                        <p>${escapeHtml(message.message)}</p>

                        <small>
                            ${message.is_read ? "Read" : "Unread"}
                        </small>

                        <div class="actions">

                            <button
                                class="btn small"
                                onclick="readMessage(${message.id})"
                            >
                                Mark Read
                            </button>

                            <button
                                class="btn danger small"
                                onclick="deleteMessage(${message.id})"
                            >
                                Delete
                            </button>

                        </div>

                    </div>
                `;

            }).join("");

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Mark Message as Read
async function readMessage(id) {

    try {

        await apiRequest(`/messages/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ is_read: 1 })
        });

        showMessage(
            "#admin-message",
            "Message marked as read."
        );

        loadMessages();

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}


// Delete Message
async function deleteMessage(id) {

    if (!confirm("Delete this message?")) {
        return;
    }

    try {

        await apiRequest(`/messages/${id}`, {
            method: "DELETE"
        });

        showMessage(
            "#admin-message",
            "Message deleted successfully."
        );

        loadMessages();

    } catch (err) {

        showMessage(
            "#admin-message",
            err.message,
            "error"
        );

    }

}