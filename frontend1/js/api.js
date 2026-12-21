
const API_BASE = "http://localhost:3000/api";


// API Request
async function apiRequest(path, options = {}) {

    const config = {
        ...options,

        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    };

    const token = localStorage.getItem("token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {

        response = await fetch(`${API_BASE}${path}`, config);

    } catch (error) {

        throw new Error(
            "Cannot connect to the server. Please make sure the backend is running."
        );

    }

    const text = await response.text();

    let data = {};

    try {

        data = text ? JSON.parse(text) : {};

    } catch {

        data = {
            message: text
        };

    }

    if (!response.ok) {

        if (response.status === 401) {

            localStorage.removeItem("token");
            localStorage.removeItem("adminUser");

        }

        throw new Error(
            data.message ||
            data.error ||
            `Request failed (${response.status})`
        );

    }

    return data;

}


// Show Message
function showMessage(target, message, type = "success") {

    const element =
        typeof target === "string"
            ? document.querySelector(target)
            : target;

    if (!element) {
        return;
    }

    element.className = `notice ${type}`;
    element.textContent = message;
    element.hidden = false;

}


// Hide Message
function hideMessage(target) {

    const element =
        typeof target === "string"
            ? document.querySelector(target)
            : target;

    if (element) {
        element.hidden = true;
    }

}


// Get List from API Response
function getList(result) {

    if (Array.isArray(result)) {
        return result;
    }

    return (
        result.data ||
        result.events ||
        result.registrations ||
        result.attendees ||
        result.messages ||
        []
    );

}


// Format Date
function formatDate(value) {

    if (!value) {
        return "Date TBA";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Invalid Date";
    }

    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    });

}


// Event Card
function eventCard(event) {

    const image = event.image_url || event.image;

    return `
        <article class="card">

            <div class="card-img">

                ${
                    image
                        ? `
                            <img
                                src="${escapeHtml(image)}"
                                alt="${escapeHtml(event.title)}"
                                style="width:100%;height:100%;object-fit:cover"
                            >
                        `
                        : "🎟️ Event"
                }

            </div>

            <div class="card-body">

                <span class="badge">
                    ${escapeHtml(event.type || "event")}
                </span>

                <h3>${escapeHtml(event.title)}</h3>

                <p>
                    ${escapeHtml(
                        (event.description || "").slice(0, 120)
                    )}
                </p>

                <div class="meta">

                    <span>
                        📅 ${formatDate(event.date)}
                    </span>

                    <span>
                        📍 ${escapeHtml(event.location || "TBA")}
                    </span>

                </div>

                <p
                    class="muted"
                    data-countdown="${escapeHtml(event.date || "")}"
                ></p>

                <a
                    class="btn"
                    href="event-details.html?id=${encodeURIComponent(event.id)}"
                >
                    View Details
                </a>

            </div>

        </article>
    `;

}


// Escape HTML
function escapeHtml(value) {

    return String(value ?? "")
        .replace(/[&<>"']/g, character => {

            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[character];

        });

}


// Start Event Countdowns
function startCountdowns() {

    document.querySelectorAll("[data-countdown]")
        .forEach(element => {

            const date = new Date(element.dataset.countdown);

            if (Number.isNaN(date.getTime())) {

                element.textContent = "";

                return;

            }

            const difference = date - new Date();

            if (difference <= 0) {

                element.textContent =
                    "This event has started / passed";

            } else {

                const days = Math.floor(
                    difference / 86400000
                );

                const hours = Math.floor(
                    (difference % 86400000) / 3600000
                );

                element.textContent =
                    `Starts in ${days} day(s), ${hours} hour(s)`;

            }

        });

}
