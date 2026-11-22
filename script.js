const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz-lRy2OfxAuIKBDYuON9Ynnu0k6tVo5FL9ijHc7WD1l52Ei2o0moR7Y6xKEvsvtdM/exec";
const LOCAL_STORAGE_KEY = "mahalaxmi-messages";
const THEME_STORAGE_KEY = "mahalaxmi-theme";
const ADMIN_ACCESS_CODE = "mahi";

const themeButton = document.getElementById("theme-button");
const contactForm = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");
const adminLoginForm = document.getElementById("admin-login-form");
const adminPasswordInput = document.getElementById("admin-password");
const adminStatus = document.getElementById("admin-status");
const adminPanel = document.getElementById("admin-panel");
const refreshMessagesButton = document.getElementById("refresh-messages-button");
const logoutButton = document.getElementById("logout-button");
const messagesContainer = document.getElementById("messages-container");

let isAdminLoggedIn = false;

try {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
  }
} catch (error) {
  console.warn("Theme storage is unavailable.", error);
}

themeButton.addEventListener("click", function () {
  document.body.classList.toggle("dark");
  const theme = document.body.classList.contains("dark") ? "dark" : "light";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    console.warn("Could not save the theme.", error);
  }
});

function saveLocalBackup(entry) {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.push(entry);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (error) {
    console.warn("Local backup failed.", error);
  }
}

function getLocalBackup() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function renderMessages(list) {
  messagesContainer.textContent = "";

  if (!list || list.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.textContent = "No messages found yet.";
    messagesContainer.appendChild(emptyMsg);
    return;
  }

  [...list].reverse().forEach(function (item) {
    const card = document.createElement("article");
    card.style.padding = "12px";
    card.style.marginTop = "12px";
    card.style.border = "1px solid #aab0c4";
    card.style.borderRadius = "8px";

    const title = document.createElement("h3");
    title.textContent = item.name || "Anonymous";

    const meta = document.createElement("p");
    const formattedTime = item.timestamp
      ? new Date(item.timestamp).toLocaleString()
      : "No timestamp";
    meta.textContent = `${item.email || ""} • ${formattedTime}`;

    const body = document.createElement("p");
    body.textContent = item.message || "";

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(body);
    messagesContainer.appendChild(card);
  });
}

async function loadMessages() {
  adminStatus.textContent = "Loading messages...";

  if (APPS_SCRIPT_URL.startsWith("http")) {
    try {
      const response = await fetch(APPS_SCRIPT_URL);
      const result = await response.json();
      if (result && result.status === "success" && Array.isArray(result.messages)) {
        renderMessages(result.messages);
        adminStatus.textContent = `Loaded ${result.messages.length} message(s) from Google Sheets.`;
        return;
      }
    } catch (error) {
      console.warn("Falling back to local browser messages.", error);
    }
  }

  const localMessages = getLocalBackup();
  renderMessages(localMessages);
  adminStatus.textContent = `Showing ${localMessages.length} message(s) from browser storage.`;
}

contactForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const name = contactForm.elements.name.value.trim();
  const email = contactForm.elements.email.value.trim();
  const message = contactForm.elements.message.value.trim();

  if (!name || !email || !message) {
    formStatus.textContent = "Please complete all three fields.";
    return;
  }

  const payload = {
    name: name,
    email: email,
    message: message,
    timestamp: new Date().toISOString()
  };

  saveLocalBackup(payload);
  formStatus.textContent = "Sending message...";

  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    formStatus.textContent = "Your message was sent to Google Sheets!";
    contactForm.reset();

    if (isAdminLoggedIn) {
      await loadMessages();
    }
  } catch (error) {
    formStatus.textContent = "Saved locally; check your Web App URL for Google Sheets.";
    console.error(error);
  }
});

adminLoginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (adminPasswordInput.value === ADMIN_ACCESS_CODE) {
    isAdminLoggedIn = true;
    adminPasswordInput.value = "";
    adminLoginForm.hidden = true;
    adminPanel.hidden = false;
    await loadMessages();
  } else {
    adminStatus.textContent = "Incorrect admin code.";
  }
});

refreshMessagesButton.addEventListener("click", async function () {
  if (isAdminLoggedIn) {
    await loadMessages();
  }
});

logoutButton.addEventListener("click", function () {
  isAdminLoggedIn = false;
  adminPanel.hidden = true;
  adminLoginForm.hidden = false;
  adminStatus.textContent = "Logged out.";
  messagesContainer.textContent = "";
});