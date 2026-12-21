document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#lookup-form");
    const searchInput = document.querySelector("#search-value");
    const listBox = document.querySelector("#my-list");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const search = searchInput.value.trim();

        hideMessage("#lookup-message");

        if (!search) {
            showMessage(
                "#lookup-message",
                "Please enter the email used for registration.",
                "error"
            );
            return;
        }

        await loadMyRegistrations(search);
    });

    async function loadMyRegistrations(email) {
        try {
            const result = await apiRequest(
                `/registrations?search=${encodeURIComponent(email)}`
            );

            const registrations = getList(result);

            if (!registrations.length) {
                listBox.innerHTML = `
                    <p class="empty">
                        No registrations found for this email.
                    </p>
                `;
                return;
            }

            listBox.innerHTML = registrations.map(registration => {
                const status = String(
                    registration.status || "registered"
                ).toLowerCase();

                const canCancel = status !== "cancelled" &&
                    status !== "attended";

                return `
                    <div class="panel">
                        <h3>
                            ${escapeHtml(
                                registration.event_title ||
                                `Event #${registration.event_id}`
                            )}
                        </h3>

                        <p>
                            Registration #${escapeHtml(registration.id)}
                        </p>

                        <p>
                            Status:
                            <strong>${escapeHtml(status)}</strong>
                        </p>

                        <p>
                            Event date:
                            ${escapeHtml(formatDate(registration.event_date))}
                        </p>

                        <p>
                            Registered at:
                            ${escapeHtml(formatDate(registration.registered_at))}
                        </p>

                        ${
                            canCancel
                                ? `
                                    <button
                                        class="btn danger small"
                                        data-cancel="${escapeHtml(registration.id)}"
                                    >
                                        Cancel Registration
                                    </button>
                                `
                                : ""
                        }
                    </div>
                `;
            }).join("");

            listBox.querySelectorAll("[data-cancel]").forEach(button => {
                button.addEventListener("click", async () => {
                    const registrationId = button.dataset.cancel;

                    if (!confirm("Are you sure you want to cancel this registration?")) {
                        return;
                    }

                    try {
                        await apiRequest(
                            `/registrations/${registrationId}/status`,
                            {
                                method: "PATCH",
                                body: JSON.stringify({
                                status: "cancelled",
                                email: email
                            })
                            }
                        );

                        showMessage(
                            "#lookup-message",
                            "Registration cancelled successfully."
                        );

                        await loadMyRegistrations(email);

                    } catch (error) {
                        showMessage(
                            "#lookup-message",
                            error.message,
                            "error"
                        );
                    }
                });
            });

        } catch (error) {
            showMessage(
                "#lookup-message",
                error.message,
                "error"
            );
        }
    }
});