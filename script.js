const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
const yearEl = document.getElementById("year");

if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

function applySiteConfig() {
  const cfg = window.SITE_CONFIG;
  if (!cfg) return;

  document.querySelectorAll("[data-config]").forEach((el) => {
    const key = el.getAttribute("data-config");
    if (cfg[key] !== undefined && cfg[key] !== "") {
      el.textContent = cfg[key];
    } else if (key === "legalExtra") {
      el.style.display = "none";
    }
  });

  document.querySelectorAll("[data-booking]").forEach((el) => el.setAttribute("href", cfg.bookingUrl));
  document.querySelectorAll("[data-phone]").forEach((el) => el.setAttribute("href", cfg.phoneHref));
  document.querySelectorAll("[data-maps]").forEach((el) => el.setAttribute("href", cfg.mapsUrl));
  document.querySelectorAll("[data-reviews]").forEach((el) => el.setAttribute("href", cfg.reviewsUrl || cfg.mapsUrl));
  document.querySelectorAll("[data-email]").forEach((el) => el.setAttribute("href", `mailto:${cfg.contactEmail}`));

  const servicesGrid = document.getElementById("servicesGrid");
  if (servicesGrid && Array.isArray(cfg.services)) {
    servicesGrid.innerHTML = cfg.services
      .map(
        (s) => `
        <article class="card">
          <div class="card-top">
            <h3>${s.name}</h3>
            <span class="price">${s.price}</span>
          </div>
          <p>${s.description}</p>
        </article>`
      )
      .join("");
  }

  const reviewsGrid = document.getElementById("reviewsGrid");
  if (reviewsGrid && Array.isArray(cfg.reviews)) {
    reviewsGrid.innerHTML = cfg.reviews
      .map(
        (r) => `
        <article class="card review-card">
          <div class="stars" aria-label="5 stelle su 5">★★★★★</div>
          <p>"${r.text}"</p>
          <div class="review-author">${r.author} <span>• ${r.source}</span></div>
        </article>`
      )
      .join("");
  }

  const faqList = document.getElementById("faqList");
  if (faqList && Array.isArray(cfg.faqs)) {
    faqList.innerHTML = cfg.faqs
      .map(
        (f) => `
        <details class="faq-item">
          <summary>${f.q}</summary>
          <p>${f.a}</p>
        </details>`
      )
      .join("");
  }
}

// Stato apertura in tempo reale (Mar-Sab 10:00-19:00, Dom & Lun Chiuso)
function updateOpenStatus() {
  const badge = document.getElementById("openStatus");
  if (!badge) return;

  const now = new Date();
  const day = now.getDay(); // 0=Dom, 1=Lun, 2=Mar... 6=Sab
  const mins = now.getHours() * 60 + now.getMinutes();

  const isOpen = day >= 2 && day <= 6 && mins >= 10 * 60 && mins < 19 * 60;
  badge.textContent = isOpen ? "Aperto ora" : "Chiuso ora";
  badge.classList.toggle("open", isOpen);
}

function initScrollReveal() {
  const sections = document.querySelectorAll(".reveal");
  if (!sections.length) return;

  if (!("IntersectionObserver" in window)) {
    sections.forEach((s) => s.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  sections.forEach((s) => observer.observe(s));
}

function initLightbox() {
  const modal = document.getElementById("lightboxModal");
  const img = document.getElementById("lightboxImg");
  const caption = document.getElementById("lightboxCaption");
  const closeBtn = document.getElementById("closeLightbox");
  if (!modal || !img || !caption) return;

  document.querySelectorAll("[data-lightbox]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      img.src = trigger.getAttribute("data-lightbox");
      img.alt = trigger.getAttribute("data-caption") || "";
      caption.textContent = trigger.getAttribute("data-caption") || "";
      modal.hidden = false;
      closeBtn?.focus();
    });
  });

  const close = () => {
    modal.hidden = true;
    img.src = "";
  };

  closeBtn?.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
}

// Gestione Cookie Consent GDPR (Linee Guida Garante Privacy Italia)
const CONSENT_KEY = "site_cookie_consent";
const CONSENT_DAYS = 180;
const CONSENT_LABELS = {
  all: "Accetta tutti",
  necessary: "Solo necessari",
  none: "Nessuno (Rifiuta)"
};

function setCookie(name, value, days) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function readConsentRecord() {
  const raw = getCookie(CONSENT_KEY) || localStorage.getItem(CONSENT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.choice) return parsed;
  } catch {
    return { choice: raw, date: null };
  }
  return null;
}

window.getCookieConsent = function () {
  const rec = readConsentRecord();
  return rec ? rec.choice : null;
};

function updateConsentStatusUI() {
  const el = document.getElementById("consentStatusText");
  if (!el) return;
  const rec = readConsentRecord();
  if (!rec) {
    el.textContent = "Stato attuale consenso: non ancora espresso.";
    return;
  }
  const label = CONSENT_LABELS[rec.choice] || rec.choice;
  const dateStr = rec.date ? ` (salvata il ${new Date(rec.date).toLocaleDateString("it-IT")})` : "";
  el.textContent = `Stato attuale consenso: ${label}${dateStr}.`;
}

function saveCookieConsent(choice) {
  const payload = JSON.stringify({ choice, date: new Date().toISOString() });
  if (choice === "none") {
    document.cookie = `${CONSENT_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
    localStorage.setItem(CONSENT_KEY, payload);
  } else {
    setCookie(CONSENT_KEY, payload, CONSENT_DAYS);
    localStorage.setItem(CONSENT_KEY, payload);
  }
  const banner = document.getElementById("cookieBanner");
  if (banner) banner.hidden = true;
  updateConsentStatusUI();
}

function initCookieAndPrivacy() {
  const banner = document.getElementById("cookieBanner");
  const closeBannerBtn = document.getElementById("closeCookieBanner");
  const openSettingsBtn = document.getElementById("openCookieSettings");
  const privacyModal = document.getElementById("privacyModal");
  const closePrivacyBtn = document.getElementById("closePrivacyModal");
  const changeFromModalBtn = document.getElementById("changeConsentFromModal");
  const consentBox = document.querySelector(".consent-status-box");
  const showBanner = Boolean(window.SITE_CONFIG && window.SITE_CONFIG.showCookieBanner);

  if (!showBanner) {
    if (banner) banner.hidden = true;
    if (openSettingsBtn) openSettingsBtn.style.display = "none";
    if (consentBox) consentBox.style.display = "none";
  } else if (banner && !window.getCookieConsent()) {
    banner.hidden = false;
  }

  document.querySelectorAll("[data-consent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      saveCookieConsent(btn.getAttribute("data-consent"));
    });
  });

  closeBannerBtn?.addEventListener("click", () => {
    saveCookieConsent("necessary");
  });

  openSettingsBtn?.addEventListener("click", () => {
    if (banner) banner.hidden = false;
  });

  document.querySelectorAll("[data-open-privacy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateConsentStatusUI();
      if (privacyModal) {
        privacyModal.hidden = false;
        closePrivacyBtn?.focus();
      }
    });
  });

  closePrivacyBtn?.addEventListener("click", () => {
    if (privacyModal) privacyModal.hidden = true;
  });

  changeFromModalBtn?.addEventListener("click", () => {
    if (privacyModal) privacyModal.hidden = true;
    if (banner) banner.hidden = false;
  });

  privacyModal?.addEventListener("click", (e) => {
    if (e.target === privacyModal) privacyModal.hidden = true;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (privacyModal && !privacyModal.hidden) privacyModal.hidden = true;
    const lightbox = document.getElementById("lightboxModal");
    if (lightbox && !lightbox.hidden) lightbox.hidden = true;
  });

  updateConsentStatusUI();
}

applySiteConfig();
updateOpenStatus();
initScrollReveal();
initLightbox();
initCookieAndPrivacy();
