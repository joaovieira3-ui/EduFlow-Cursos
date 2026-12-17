/* ==========================================================================
   EduFlow — Lógica de Navegação, Catálogo, Validação, API e Acessibilidade
   ========================================================================== */

(function () {
  "use strict";

  const fallbackCourses = Array.isArray(window.EDUFLOW_COURSES) ? window.EDUFLOW_COURSES : [];

  const STORAGE_KEYS = {
    enrollments: "eduflow_enrollments_v1",
    user: "eduflow_user_v1"
  };

  const state = {
    courses: fallbackCourses.slice(),
    screen: "inicio",
    selectedCourseId: fallbackCourses[0] ? fallbackCourses[0].id : null,
    searchQuery: "",
    activeCategory: "Todos",
    enrollments: loadFromStorage(STORAGE_KEYS.enrollments, []),
    user: loadFromStorage(STORAGE_KEYS.user, null),
    lastConfirmation: null,
    lastFocusedElement: null,
    isSubmitting: false
  };

  const screens = {
    inicio: document.getElementById("screen-inicio"),
    listagem: document.getElementById("screen-listagem"),
    detalhes: document.getElementById("screen-detalhes"),
    inscricao: document.getElementById("screen-inscricao"),
    confirmacao: document.getElementById("screen-confirmacao")
  };

  const els = {
    srAnnouncer: document.getElementById("sr-announcer"),
    mainContent: document.getElementById("main-content"),
    menuToggle: document.getElementById("menu-toggle"),
    primaryNav: document.getElementById("primary-nav"),
    navLinks: document.querySelectorAll("[data-nav]"),
    btnMyCourses: document.getElementById("btn-my-courses"),
    myCoursesCount: document.getElementById("my-courses-count"),
    btnAuth: document.getElementById("btn-auth"),

    // Tela 1
    btnHeroExplore: document.getElementById("btn-hero-explore"),
    featuredGrid: document.getElementById("featured-grid"),

    // Tela 2
    searchForm: document.getElementById("search-form"),
    searchInput: document.getElementById("search-input"),
    categoryFilters: document.getElementById("category-filters"),
    resultsStatus: document.getElementById("results-status"),
    catalogGrid: document.getElementById("catalog-grid"),
    catalogEmpty: document.getElementById("catalog-empty"),
    btnClearFilters: document.getElementById("btn-clear-filters"),

    // Tela 3
    detailBreadcrumbCurrent: document.getElementById("detail-breadcrumb-current"),
    detailTitle: document.getElementById("detail-title"),
    btnDetailBack: document.getElementById("btn-detail-back"),
    detailPreview: document.getElementById("detail-preview"),
    detailPreviewImage: document.getElementById("detail-preview-image"),
    detailCategoryBadge: document.getElementById("detail-category-badge"),
    btnPreviewPlay: document.getElementById("btn-preview-play"),
    previewCaption: document.getElementById("preview-caption"),
    detailDescription: document.getElementById("detail-description"),
    detailInstructor: document.getElementById("detail-instructor"),
    detailDuration: document.getElementById("detail-duration"),
    detailLevel: document.getElementById("detail-level"),
    detailSyllabus: document.getElementById("detail-syllabus"),
    sidebarCourseTitle: document.getElementById("sidebar-course-title"),
    sidebarRating: document.getElementById("sidebar-rating"),
    sidebarSummary: document.getElementById("sidebar-summary"),
    sidebarPrice: document.getElementById("sidebar-price"),
    btnGoEnroll: document.getElementById("btn-go-enroll"),

    // Tela 4
    breadcrumbBackDetail: document.getElementById("breadcrumb-back-detail"),
    enrollmentForm: document.getElementById("enrollment-form"),
    inputName: document.getElementById("input-name"),
    inputEmail: document.getElementById("input-email"),
    inputPhone: document.getElementById("input-phone"),
    inputTerms: document.getElementById("input-terms"),
    errorName: document.getElementById("error-name"),
    errorEmail: document.getElementById("error-email"),
    errorPhone: document.getElementById("error-phone"),
    errorTerms: document.getElementById("error-terms"),
    alreadyEnrolledAlert: document.getElementById("already-enrolled-alert"),
    btnOpenAlreadyEnrolled: document.getElementById("btn-open-already-enrolled"),
    formSummaryError: document.getElementById("form-summary-error"),
    summaryCategory: document.getElementById("summary-category"),
    summaryCourseName: document.getElementById("summary-course-name"),
    summaryCourseMeta: document.getElementById("summary-course-meta"),
    summaryPrice: document.getElementById("summary-price"),
    btnConfirmEnroll: document.getElementById("btn-confirm-enroll"),
    btnEnrollBack: document.getElementById("btn-enroll-back"),

    // Tela 5
    confirmCourseName: document.getElementById("confirm-course-name"),
    confirmUserEmail: document.getElementById("confirm-user-email"),
    confirmProtocol: document.getElementById("confirm-protocol"),
    btnAccessCourse: document.getElementById("btn-access-course"),
    btnBackHome: document.getElementById("btn-back-home"),

    // Modal
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalDialog: document.querySelector(".modal-dialog"),
    modalTitle: document.getElementById("modal-title"),
    modalBody: document.getElementById("modal-body"),
    modalClose: document.getElementById("modal-close")
  };

  /* ========================================================================
     Utilitários
     ======================================================================== */

  function isHttpOrigin() {
    return window.location.protocol === "http:" || window.location.protocol === "https:";
  }

  function loadFromStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveToStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignora erro caso armazenamento esteja indisponível
    }
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = String(str ?? "");
    return div.innerHTML;
  }

  function getCourseById(id) {
    return state.courses.find((c) => c.id === id) || state.courses[0] || null;
  }

  function isEnrolled(courseId) {
    return state.enrollments.some((item) => item.courseId === courseId);
  }

  function announce(message) {
    if (!els.srAnnouncer) return;
    els.srAnnouncer.textContent = "";
    window.setTimeout(() => {
      els.srAnnouncer.textContent = message;
    }, 30);
  }

  async function syncCoursesFromServer() {
    if (!isHttpOrigin() || typeof fetch !== "function") return;
    try {
      const response = await fetch("/api/courses", {
        headers: { Accept: "application/json" }
      });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data.courses) && data.courses.length > 0) {
        state.courses = data.courses;
        if (!state.courses.some((c) => c.id === state.selectedCourseId)) {
          state.selectedCourseId = state.courses[0].id;
        }
        renderCurrentScreen();
      }
    } catch {
      // Em modo estático (ex.: python http.server), mantém os dados locais de data.js
    }
  }

  /* ========================================================================
     Navegação e Roteamento
     ======================================================================== */

  function buildHash(screen, courseId) {
    if (screen === "listagem") return "#cursos";
    if (screen === "detalhes" && courseId) return `#detalhes/${courseId}`;
    if (screen === "inscricao" && courseId) return `#inscricao/${courseId}`;
    if (screen === "confirmacao") return "#confirmacao";
    return "#inicio";
  }

  function renderCurrentScreen() {
    if (state.screen === "inicio") {
      renderFeaturedCourses();
    } else if (state.screen === "listagem") {
      renderCatalog();
    } else if (state.screen === "detalhes") {
      renderCourseDetails(state.selectedCourseId);
    } else if (state.screen === "inscricao") {
      renderEnrollmentSummary(state.selectedCourseId);
    } else if (state.screen === "confirmacao") {
      renderConfirmation();
    }
  }

  function navigateTo(screen, options = {}) {
    const { courseId = state.selectedCourseId, updateHash = true, focusMain = true } = options;

    if (courseId && getCourseById(courseId)) {
      state.selectedCourseId = courseId;
    }

    if (screen === "confirmacao" && !state.lastConfirmation) {
      screen = "inicio";
    }

    state.screen = screens[screen] ? screen : "inicio";

    Object.entries(screens).forEach(([key, sectionEl]) => {
      const active = key === state.screen;
      sectionEl.hidden = !active;
      sectionEl.classList.toggle("is-active", active);
    });

    updateHeaderActiveNav();
    closeMobileMenu();
    renderCurrentScreen();

    if (updateHash) {
      const targetHash = buildHash(state.screen, state.selectedCourseId);
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
    if (focusMain && els.mainContent) {
      els.mainContent.focus({ preventScroll: true });
    }
  }

  function handleHashChange() {
    const rawHash = window.location.hash.replace(/^#/, "");
    if (!rawHash || rawHash === "inicio") {
      navigateTo("inicio", { updateHash: false, focusMain: false });
      return;
    }
    if (rawHash === "cursos") {
      navigateTo("listagem", { updateHash: false, focusMain: false });
      return;
    }
    if (rawHash.startsWith("detalhes/")) {
      const id = rawHash.slice("detalhes/".length);
      navigateTo("detalhes", { courseId: id, updateHash: false, focusMain: false });
      return;
    }
    if (rawHash.startsWith("inscricao/")) {
      const id = rawHash.slice("inscricao/".length);
      navigateTo("inscricao", { courseId: id, updateHash: false, focusMain: false });
      return;
    }
    if (rawHash === "confirmacao" && state.lastConfirmation) {
      navigateTo("confirmacao", { updateHash: false, focusMain: false });
      return;
    }
    navigateTo("inicio", { updateHash: false, focusMain: false });
  }

  function updateHeaderActiveNav() {
    const activeTarget =
      state.screen === "inicio"
        ? "inicio"
        : state.screen === "listagem" || state.screen === "detalhes" || state.screen === "inscricao"
          ? "listagem"
          : "";

    els.navLinks.forEach((link) => {
      if (!link.classList.contains("nav-link")) return;
      const isMatch = link.dataset.nav === activeTarget;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function closeMobileMenu() {
    if (!els.primaryNav || !els.menuToggle) return;
    els.primaryNav.classList.remove("is-open");
    els.menuToggle.setAttribute("aria-expanded", "false");
  }

  /* ========================================================================
     Renderização dos Cartões (Tela 1 e Tela 2)
     ======================================================================== */

  function createCourseCard(course) {
    const enrolled = isEnrolled(course.id);
    const article = document.createElement("article");
    article.className = "course-card";

    const imageMarkup = course.image
      ? `<img class="course-thumb-img" src="${escapeHTML(course.image)}" alt="${escapeHTML(course.imageAlt || course.title)}" loading="lazy" />`
      : "";

    article.innerHTML = `
      <div class="course-thumb course-thumb--${escapeHTML(course.thumbVariant)}" data-open-details>
        ${imageMarkup}
        <div class="course-thumb-scrim" aria-hidden="true"></div>
        <div class="course-thumb-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M8 5.14v14l11-7-11-7z" />
          </svg>
        </div>
      </div>
      <div class="course-body">
        <span class="course-category course-category--${escapeHTML(course.thumbVariant)}">
          ${escapeHTML(course.category)}
        </span>
        <h3 class="course-title" data-open-details>${escapeHTML(course.title)}</h3>
        <p class="course-summary">${escapeHTML(course.shortSummary)}</p>
        <div class="course-meta-line">${escapeHTML(course.instructor)} • ${escapeHTML(course.duration)}</div>
        <div class="course-footer">
          ${
            enrolled
              ? `<span class="course-enrolled-pill">✓ Inscrito</span>`
              : `<strong class="course-price">${formatBRL(course.price)}</strong>`
          }
          <button type="button" class="btn btn-secondary btn-sm" data-course-id="${escapeHTML(course.id)}">
            ${enrolled ? "Ver curso" : "Ver detalhes"}
          </button>
        </div>
      </div>
    `;

    const thumbImg = article.querySelector(".course-thumb-img");
    if (thumbImg) {
      thumbImg.addEventListener("error", () => {
        thumbImg.remove();
      });
    }

    const openDetails = () => navigateTo("detalhes", { courseId: course.id });
    article.querySelectorAll("[data-open-details]").forEach((el) => {
      el.addEventListener("click", openDetails);
    });
    article.querySelector("button[data-course-id]").addEventListener("click", openDetails);

    return article;
  }

  function renderFeaturedCourses() {
    els.featuredGrid.innerHTML = "";
    const featured = state.courses.filter((c) => c.featured).slice(0, 3);
    featured.forEach((course) => {
      els.featuredGrid.appendChild(createCourseCard(course));
    });
  }

  function getFilteredCourses() {
    const query = state.searchQuery.trim().toLowerCase();
    return state.courses.filter((course) => {
      const matchesCategory =
        state.activeCategory === "Todos" || course.category === state.activeCategory;
      if (!matchesCategory) return false;

      if (!query) return true;
      const syllabusText = Array.isArray(course.syllabus)
        ? course.syllabus.map((m) => `${m.title} ${m.detail}`).join(" ")
        : "";
      const haystack = `${course.title} ${course.category} ${course.instructor} ${course.shortSummary} ${course.level} ${syllabusText}`.toLowerCase();
      return haystack.includes(query);
    });
  }

  function renderCatalog() {
    const filtered = getFilteredCourses();
    els.catalogGrid.innerHTML = "";

    if (filtered.length === 0) {
      els.catalogGrid.hidden = true;
      els.catalogEmpty.hidden = false;
      els.resultsStatus.textContent = "0 cursos encontrados.";
      return;
    }

    els.catalogGrid.hidden = false;
    els.catalogEmpty.hidden = true;

    const totalLabel = filtered.length === 1 ? "1 curso encontrado" : `${filtered.length} cursos encontrados`;
    const categoryNote = state.activeCategory === "Todos" ? "" : ` em ${state.activeCategory}`;
    const queryNote = state.searchQuery.trim() ? ` para "${state.searchQuery.trim()}"` : "";
    els.resultsStatus.textContent = `${totalLabel}${categoryNote}${queryNote}.`;

    filtered.forEach((course) => {
      els.catalogGrid.appendChild(createCourseCard(course));
    });
  }

  /* ========================================================================
     TELA 3: Detalhes do Curso
     ======================================================================== */

  function renderCourseDetails(courseId) {
    const course = getCourseById(courseId);
    if (!course) return;

    state.selectedCourseId = course.id;
    const enrolled = isEnrolled(course.id);

    els.detailBreadcrumbCurrent.textContent = course.title;
    els.detailTitle.textContent = course.title;
    els.detailCategoryBadge.textContent = course.category;

    els.detailPreview.className = `detail-preview course-thumb--${course.thumbVariant}`;
    if (course.image) {
      els.detailPreviewImage.src = course.image;
      els.detailPreviewImage.alt = course.imageAlt || course.title;
      els.detailPreviewImage.hidden = false;
    } else {
      els.detailPreviewImage.hidden = true;
    }

    els.previewCaption.textContent = `Clique para assistir à apresentação de "${course.title}"`;
    els.detailDescription.textContent = course.description;
    els.detailInstructor.textContent = course.instructor;
    els.detailDuration.textContent = course.duration;
    els.detailLevel.textContent = course.level;

    els.detailSyllabus.innerHTML = "";
    course.syllabus.forEach((mod) => {
      const li = document.createElement("li");
      li.className = "syllabus-item";
      li.innerHTML = `<strong>${escapeHTML(mod.title)}</strong><span>${escapeHTML(mod.detail)}</span>`;
      els.detailSyllabus.appendChild(li);
    });

    els.sidebarCourseTitle.textContent = course.title;
    els.sidebarRating.textContent = course.rating;
    els.sidebarSummary.textContent = course.shortSummary;
    els.sidebarPrice.textContent = formatBRL(course.price);

    els.btnGoEnroll.textContent = enrolled ? "Acessar curso já matriculado" : "Inscrever-se";
  }

  /* ========================================================================
     TELA 4: Processo de Inscrição e Prevenção de Erros
     ======================================================================== */

  function renderEnrollmentSummary(courseId) {
    const course = getCourseById(courseId);
    if (!course) return;

    const enrolled = isEnrolled(course.id);
    els.alreadyEnrolledAlert.hidden = !enrolled;

    els.summaryCategory.textContent = course.category;
    els.summaryCourseName.textContent = course.title;
    els.summaryCourseMeta.textContent = `${course.instructor} • ${course.duration}`;
    els.summaryPrice.textContent = formatBRL(course.price);

    if (state.user) {
      if (!els.inputName.value && state.user.name) {
        els.inputName.value = state.user.name;
      }
      if (!els.inputEmail.value && state.user.email) {
        els.inputEmail.value = state.user.email;
      }
    }

    els.inputTerms.checked = false;
    clearFormErrors();
  }

  function formatPhoneBR(value) {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }

  function setFieldError(inputEl, errorEl, message) {
    if (message) {
      inputEl.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
      return false;
    }
    inputEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
    return true;
  }

  function clearFormErrors() {
    setFieldError(els.inputName, els.errorName, "");
    setFieldError(els.inputEmail, els.errorEmail, "");
    setFieldError(els.inputPhone, els.errorPhone, "");
    setFieldError(els.inputTerms, els.errorTerms, "");
    els.formSummaryError.hidden = true;
  }

  function validateName() {
    const val = els.inputName.value.trim();
    if (!val) {
      return setFieldError(els.inputName, els.errorName, "Informe seu nome completo.");
    }
    if (val.length < 3 || !val.includes(" ")) {
      return setFieldError(els.inputName, els.errorName, "Digite nome e sobrenome para o certificado.");
    }
    return setFieldError(els.inputName, els.errorName, "");
  }

  function validateEmail() {
    const val = els.inputEmail.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!val) {
      return setFieldError(els.inputEmail, els.errorEmail, "Informe um endereço de e-mail.");
    }
    if (!emailRegex.test(val)) {
      return setFieldError(els.inputEmail, els.errorEmail, "Digite um e-mail válido (ex.: nome@dominio.com).");
    }
    return setFieldError(els.inputEmail, els.errorEmail, "");
  }

  function validatePhone() {
    const digits = els.inputPhone.value.replace(/\D/g, "");
    if (!digits) {
      return setFieldError(els.inputPhone, els.errorPhone, "Informe um telefone para contato.");
    }
    if (digits.length < 10) {
      return setFieldError(els.inputPhone, els.errorPhone, "Digite o DDD e o número completo com 10 ou 11 dígitos.");
    }
    return setFieldError(els.inputPhone, els.errorPhone, "");
  }

  function validateTerms() {
    if (!els.inputTerms.checked) {
      return setFieldError(els.inputTerms, els.errorTerms, "É necessário aceitar os termos para concluir a matrícula.");
    }
    return setFieldError(els.inputTerms, els.errorTerms, "");
  }

  async function submitEnrollmentToServer(payload) {
    if (!isHttpOrigin() || typeof fetch !== "function") return null;
    try {
      const response = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (response.status === 404 || response.status === 405 || response.status === 501) {
        // Servidor puramente estático (ex.: python http.server) — prossegue em modo local
        return null;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Não foi possível concluir a matrícula.");
      }
      return data.enrollment || null;
    } catch (err) {
      if (err instanceof TypeError) {
        return null;
      }
      throw err;
    }
  }

  async function handleEnrollmentSubmit(event) {
    event.preventDefault();
    if (state.isSubmitting) return;

    const validName = validateName();
    const validEmail = validateEmail();
    const validPhone = validatePhone();
    const validTerms = validateTerms();

    const allValid = validName && validEmail && validPhone && validTerms;
    if (!allValid) {
      els.formSummaryError.textContent =
        "Por favor, corrija os campos destacados antes de confirmar sua inscrição.";
      els.formSummaryError.hidden = false;
      const firstInvalid = els.enrollmentForm.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      announce("Há erros no formulário. Verifique os campos obrigatórios.");
      return;
    }

    els.formSummaryError.hidden = true;
    const course = getCourseById(state.selectedCourseId);
    const payload = {
      courseId: course.id,
      studentName: els.inputName.value.trim(),
      studentEmail: els.inputEmail.value.trim(),
      studentPhone: els.inputPhone.value.trim(),
      acceptedTerms: els.inputTerms.checked
    };

    state.isSubmitting = true;
    els.btnConfirmEnroll.disabled = true;
    els.btnConfirmEnroll.textContent = "Confirmando inscrição...";

    try {
      const serverRecord = await submitEnrollmentToServer(payload);

      const enrollmentRecord = serverRecord || {
        courseId: course.id,
        courseTitle: course.title,
        studentName: payload.studentName,
        studentEmail: payload.studentEmail,
        studentPhone: payload.studentPhone,
        protocol: `EF-2026-${String(Math.floor(1000 + Math.random() * 9000))}`,
        enrolledAt: new Date().toISOString()
      };

      if (!isEnrolled(course.id)) {
        state.enrollments.push(enrollmentRecord);
        saveToStorage(STORAGE_KEYS.enrollments, state.enrollments);
      }

      state.user = {
        name: enrollmentRecord.studentName,
        email: enrollmentRecord.studentEmail
      };
      saveToStorage(STORAGE_KEYS.user, state.user);

      state.lastConfirmation = enrollmentRecord;
      updateEnrollmentsBadge();
      updateAuthButton();

      announce(`Matrícula realizada com sucesso no curso ${course.title}.`);
      navigateTo("confirmacao", { courseId: course.id });
    } catch (err) {
      els.formSummaryError.textContent = err.message || "Erro ao processar inscrição.";
      els.formSummaryError.hidden = false;
      announce(els.formSummaryError.textContent);
    } finally {
      state.isSubmitting = false;
      els.btnConfirmEnroll.disabled = false;
      els.btnConfirmEnroll.textContent = "Confirmar inscrição";
    }
  }

  /* ========================================================================
     TELA 5: Confirmação
     ======================================================================== */

  function renderConfirmation() {
    if (!state.lastConfirmation) return;
    els.confirmCourseName.textContent = state.lastConfirmation.courseTitle;
    els.confirmUserEmail.textContent = state.lastConfirmation.studentEmail;
    els.confirmProtocol.textContent = `Protocolo #${state.lastConfirmation.protocol}`;
  }

  /* ========================================================================
     Modais de Apoio (Meus Cursos, Prévia de Aula e Entrar)
     ======================================================================== */

  function getModalFocusableElements() {
    if (!els.modalDialog) return [];
    return Array.from(
      els.modalDialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function handleModalFocusTrap(event) {
    if (event.key !== "Tab" || els.modalBackdrop.hidden) return;
    const focusables = getModalFocusableElements();
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openModal(title, htmlContent) {
    state.lastFocusedElement = document.activeElement;
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = htmlContent;
    els.modalBackdrop.hidden = false;
    els.modalClose.focus();
  }

  function closeModal() {
    if (els.modalBackdrop.hidden) return;
    els.modalBackdrop.hidden = true;
    els.modalBody.innerHTML = "";
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function openMyCoursesModal() {
    if (state.enrollments.length === 0) {
      openModal(
        "Meus cursos",
        `
        <p>Você ainda não possui matrículas ativas.</p>
        <p style="color: var(--color-text-muted); margin-bottom: 20px;">
          Explore o catálogo para escolher seu primeiro curso.
        </p>
        <button type="button" class="btn btn-primary" id="modal-explore-btn">Explorar cursos</button>
        `
      );
      document.getElementById("modal-explore-btn").addEventListener("click", () => {
        closeModal();
        navigateTo("listagem");
      });
      return;
    }

    const listHTML = state.enrollments
      .map((item) => {
        const course = getCourseById(item.courseId);
        return `
          <div class="enrolled-item">
            <div class="enrolled-item-info">
              <strong>${escapeHTML(course ? course.title : item.courseTitle)}</strong>
              <span>Protocolo #${escapeHTML(item.protocol)} • Acesso liberado</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-open-course="${escapeHTML(item.courseId)}">
              Acessar
            </button>
          </div>
        `;
      })
      .join("");

    openModal("Meus cursos", `<div class="enrolled-list">${listHTML}</div>`);

    els.modalBody.querySelectorAll("[data-open-course]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-open-course");
        closeModal();
        openCoursePlayerModal(id);
      });
    });
  }

  function openCoursePlayerModal(courseId) {
    const course = getCourseById(courseId);
    if (!course) return;

    const firstModule = course.syllabus[0]
      ? course.syllabus[0].title
      : "Módulo 1 — Boas-vindas";

    openModal(
      course.title,
      `
      <div class="preview-video-box">
        <p style="margin: 0 0 8px; font-weight: 700; font-size: 1.05rem;">Aula em andamento</p>
        <p style="margin: 0; opacity: 0.92;">${escapeHTML(firstModule)}</p>
      </div>
      <p style="margin: 0 0 16px; color: var(--color-text-muted);">
        Instrutor: <strong>${escapeHTML(course.instructor)}</strong> • Duração total: <strong>${escapeHTML(course.duration)}</strong>
      </p>
      <button type="button" class="btn btn-secondary btn-block" id="modal-view-syllabus">
        Ver página completa do curso
      </button>
      `
    );

    document.getElementById("modal-view-syllabus").addEventListener("click", () => {
      closeModal();
      navigateTo("detalhes", { courseId: course.id });
    });
  }

  function openPreviewModal(courseId) {
    const course = getCourseById(courseId);
    if (!course) return;

    const enrolled = isEnrolled(course.id);

    openModal(
      `Prévia: ${course.title}`,
      `
      <div class="preview-video-box">
        <p style="margin: 0 0 6px; font-weight: 800; font-size: 1.15rem;">Apresentação do Curso</p>
        <p style="margin: 0; opacity: 0.95;">${escapeHTML(course.shortSummary)}</p>
      </div>
      <p style="margin: 0 0 18px; color: var(--color-text-muted);">
        Ministrado por <strong>${escapeHTML(course.instructor)}</strong> (${escapeHTML(course.duration)}).
      </p>
      <button type="button" class="btn btn-primary btn-block" id="modal-enroll-now">
        ${enrolled ? "Acessar curso já matriculado" : "Inscrever-se neste curso"}
      </button>
      `
    );

    document.getElementById("modal-enroll-now").addEventListener("click", () => {
      closeModal();
      if (enrolled) {
        openCoursePlayerModal(course.id);
      } else {
        navigateTo("inscricao", { courseId: course.id });
      }
    });
  }

  function openAuthModal() {
    const currentName = state.user ? state.user.name : "";
    const currentEmail = state.user ? state.user.email : "";

    openModal(
      state.user ? "Sua conta EduFlow" : "Entrar na EduFlow",
      `
      <form id="auth-modal-form" novalidate>
        <div class="form-group">
          <label for="auth-name" class="form-label">Nome completo <span class="req-mark">*</span></label>
          <input type="text" id="auth-name" class="form-control" value="${escapeHTML(currentName)}" placeholder="Ex.: Maria Oliveira" aria-describedby="auth-name-error" required />
          <p class="field-error" id="auth-name-error" role="alert"></p>
        </div>
        <div class="form-group">
          <label for="auth-email" class="form-label">E-mail <span class="req-mark">*</span></label>
          <input type="email" id="auth-email" class="form-control" value="${escapeHTML(currentEmail)}" placeholder="voce@exemplo.com" aria-describedby="auth-email-error" required />
          <p class="field-error" id="auth-email-error" role="alert"></p>
        </div>
        <div class="modal-actions-stack">
          <button type="submit" class="btn btn-primary btn-block">Salvar acesso</button>
          ${state.user ? `<button type="button" class="btn btn-ghost btn-block" id="auth-logout-btn">Sair da conta</button>` : ""}
        </div>
      </form>
      `
    );

    const authForm = document.getElementById("auth-modal-form");
    const authName = document.getElementById("auth-name");
    const authEmail = document.getElementById("auth-email");
    const authNameErr = document.getElementById("auth-name-error");
    const authEmailErr = document.getElementById("auth-email-error");
    const logoutBtn = document.getElementById("auth-logout-btn");

    authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = authName.value.trim();
      const email = authEmail.value.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

      const validN = setFieldError(authName, authNameErr, name.length >= 2 ? "" : "Informe seu nome.");
      const validE = setFieldError(authEmail, authEmailErr, emailRegex.test(email) ? "" : "Informe um e-mail válido.");

      if (!validN || !validE) {
        (validN ? authEmail : authName).focus();
        return;
      }

      state.user = { name, email };
      saveToStorage(STORAGE_KEYS.user, state.user);
      updateAuthButton();
      closeModal();
      announce(`Sessão iniciada como ${name}.`);
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        state.user = null;
        saveToStorage(STORAGE_KEYS.user, null);
        updateAuthButton();
        closeModal();
        announce("Você saiu da conta EduFlow.");
      });
    }
  }

  function updateEnrollmentsBadge() {
    const count = state.enrollments.length;
    els.myCoursesCount.textContent = String(count);
    els.myCoursesCount.hidden = count === 0;
  }

  function updateAuthButton() {
    if (state.user && state.user.name) {
      const firstName = state.user.name.split(" ")[0];
      els.btnAuth.textContent = firstName;
      els.btnAuth.setAttribute("aria-label", `Conta conectada: ${state.user.name}`);
    } else {
      els.btnAuth.textContent = "Entrar";
      els.btnAuth.setAttribute("aria-label", "Entrar");
    }
  }

  /* ========================================================================
     Eventos e Inicialização
     ======================================================================== */

  function bindEvents() {
    els.menuToggle.addEventListener("click", () => {
      const expanded = els.menuToggle.getAttribute("aria-expanded") === "true";
      els.menuToggle.setAttribute("aria-expanded", String(!expanded));
      els.primaryNav.classList.toggle("is-open", !expanded);
    });

    els.navLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        navigateTo(link.dataset.nav);
      });
    });

    els.btnHeroExplore.addEventListener("click", () => {
      navigateTo("listagem");
    });

    els.searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      state.searchQuery = els.searchInput.value;
      renderCatalog();
      announce(els.resultsStatus.textContent);
    });

    els.searchInput.addEventListener("input", () => {
      state.searchQuery = els.searchInput.value;
      renderCatalog();
    });

    els.categoryFilters.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;

      state.activeCategory = pill.dataset.category;
      els.categoryFilters.querySelectorAll(".filter-pill").forEach((btn) => {
        const active = btn === pill;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      renderCatalog();
      announce(els.resultsStatus.textContent);
    });

    els.btnClearFilters.addEventListener("click", () => {
      state.searchQuery = "";
      state.activeCategory = "Todos";
      els.searchInput.value = "";
      els.categoryFilters.querySelectorAll(".filter-pill").forEach((btn) => {
        const active = btn.dataset.category === "Todos";
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      renderCatalog();
      els.searchInput.focus();
    });

    els.detailPreviewImage.addEventListener("error", () => {
      els.detailPreviewImage.hidden = true;
    });

    els.btnDetailBack.addEventListener("click", () => {
      navigateTo("listagem");
    });

    els.btnPreviewPlay.addEventListener("click", () => {
      openPreviewModal(state.selectedCourseId);
    });

    els.btnGoEnroll.addEventListener("click", () => {
      if (isEnrolled(state.selectedCourseId)) {
        openCoursePlayerModal(state.selectedCourseId);
      } else {
        navigateTo("inscricao", { courseId: state.selectedCourseId });
      }
    });

    els.breadcrumbBackDetail.addEventListener("click", () => {
      navigateTo("detalhes", { courseId: state.selectedCourseId });
    });

    els.btnEnrollBack.addEventListener("click", () => {
      navigateTo("detalhes", { courseId: state.selectedCourseId });
    });

    els.btnOpenAlreadyEnrolled.addEventListener("click", () => {
      openCoursePlayerModal(state.selectedCourseId);
    });

    els.inputName.addEventListener("blur", validateName);
    els.inputName.addEventListener("input", () => {
      if (els.inputName.getAttribute("aria-invalid") === "true") validateName();
    });

    els.inputEmail.addEventListener("blur", validateEmail);
    els.inputEmail.addEventListener("input", () => {
      if (els.inputEmail.getAttribute("aria-invalid") === "true") validateEmail();
    });

    els.inputPhone.addEventListener("input", () => {
      els.inputPhone.value = formatPhoneBR(els.inputPhone.value);
      if (els.inputPhone.getAttribute("aria-invalid") === "true") validatePhone();
    });
    els.inputPhone.addEventListener("blur", validatePhone);
    els.inputTerms.addEventListener("change", validateTerms);

    els.enrollmentForm.addEventListener("submit", handleEnrollmentSubmit);

    els.btnAccessCourse.addEventListener("click", () => {
      const courseId = state.lastConfirmation ? state.lastConfirmation.courseId : state.selectedCourseId;
      openCoursePlayerModal(courseId);
    });

    els.btnBackHome.addEventListener("click", () => {
      navigateTo("inicio");
    });

    els.btnMyCourses.addEventListener("click", () => {
      closeMobileMenu();
      openMyCoursesModal();
    });

    els.btnAuth.addEventListener("click", () => {
      closeMobileMenu();
      openAuthModal();
    });

    els.modalClose.addEventListener("click", closeModal);
    els.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === els.modalBackdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal();
        closeMobileMenu();
      } else {
        handleModalFocusTrap(e);
      }
    });

    window.addEventListener("hashchange", handleHashChange);
  }

  function init() {
    bindEvents();
    updateEnrollmentsBadge();
    updateAuthButton();
    renderFeaturedCourses();
    renderCatalog();
    handleHashChange();
    syncCoursesFromServer();
  }

  init();
})();
