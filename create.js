
const invitationForm = document.getElementById("invitationForm");
const guestInput = document.getElementById("guestInput");
const resultBox = document.getElementById("resultBox");
const generatedLink = document.getElementById("generatedLink");
const copyLinkBtn = document.getElementById("copyLinkBtn");
const whatsappBtn = document.getElementById("whatsappBtn");

const WORKER_URL =
    "https://still-salad-532bali-rabia-invitations.mirzaali78th.workers.dev";

const GUEST_WEBSITE =
    "https://developer78th.github.io/shaadi/";

const eventInputs = {
    Mehndi: {
        mode: document.getElementById("modeMehndi"),
        persons: document.getElementById("personsMehndi")
    },
    Baraat: {
        mode: document.getElementById("modeBaraat"),
        persons: document.getElementById("personsBaraat")
    },
    Walima: {
        mode: document.getElementById("modeWalima"),
        persons: document.getElementById("personsWalima")
    }
};

// Enable event options when checkbox is selected
document.querySelectorAll('input[name="event"]').forEach(checkbox => {
    checkbox.addEventListener("change", function () {
        const fields = eventInputs[this.value];

        fields.mode.disabled = !this.checked;
        fields.persons.disabled =
            !this.checked || fields.mode.value !== "limited";
    });
});

// Enable person count only for Limited Persons
Object.values(eventInputs).forEach(fields => {
    fields.mode.addEventListener("change", function () {
        const checkbox = this.closest(".event-box")
            .querySelector('input[name="event"]');

        fields.persons.disabled =
            !checkbox.checked || this.value !== "limited";
    });
});

// Generate secure invitation
invitationForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const guestName = guestInput.value.trim();

    if (!guestName || guestName.length > 100) {
        alert("Please enter a guest name (maximum 100 characters).");
        return;
    }

    const selectedEvents = Array.from(
        document.querySelectorAll('input[name="event"]:checked')
    );

    if (selectedEvents.length === 0) {
        alert("Please select at least one event.");
        return;
    }

    // Get Turnstile verification token
    const turnstileToken =
        document.querySelector('[name="cf-turnstile-response"]')?.value;

    if (!turnstileToken) {
        alert("Please complete the security verification.");
        return;
    }

    const eventNames = [];
    const persons = {};

    for (const checkbox of selectedEvents) {
        const eventName = checkbox.value;
        const fields = eventInputs[eventName];
        const mode = fields.mode.value;

        eventNames.push(eventName);

        if (mode === "all") {
            persons[eventName] = { mode: "all" };
        } else {
            const count = Number(fields.persons.value);

            if (!Number.isInteger(count) || count < 1 || count > 100) {
                alert("Enter a valid number of persons for " + eventName);
                return;
            }

            persons[eventName] = {
                mode: "limited",
                count: count
            };
        }
    }

    const invitationData = {
        guestName,
        events: eventNames,
        persons,
        turnstileToken
    };

    const submitButton = invitationForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Generating...";

    try {
        const response = await fetch(WORKER_URL + "/create", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(invitationData)
        });

        const result = await response.json();

        if (!response.ok || !result.token) {
            throw new Error(result.error || "Invitation generation failed.");
        }

        const invitationURL = new URL(GUEST_WEBSITE);
        invitationURL.searchParams.set("token", result.token);

        generatedLink.value = invitationURL.href;
        resultBox.classList.remove("hidden");

        alert("Invitation created successfully!");

        // Reset Turnstile after successful generation
        if (window.turnstile) {
            window.turnstile.reset();
        }

    } catch (error) {
        console.error(error);
        alert(error.message || "Unable to generate invitation.");

        if (window.turnstile) {
            window.turnstile.reset();
        }
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Generate Invitation Link";
    }
});

// Copy invitation link
copyLinkBtn.addEventListener("click", async function () {
    if (!generatedLink.value) return;

    try {
        await navigator.clipboard.writeText(generatedLink.value);
        alert("Invitation link copied!");
    } catch {
        generatedLink.select();
        document.execCommand("copy");
        alert("Invitation link copied!");
    }
});

// Share on WhatsApp
whatsappBtn.addEventListener("click", function () {
    if (!generatedLink.value) {
        alert("Please generate an invitation first.");
        return;
    }

    const message =
        "You are invited to our wedding celebration! 💚\n\n" +
        "Your personal invitation:\n" +
        generatedLink.value;

    window.open(
        "https://wa.me/?text=" + encodeURIComponent(message),
        "_blank"
    );
});
