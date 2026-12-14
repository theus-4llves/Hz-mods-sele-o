
// ==========================================
// HZ MODS - PAINEL ADMINISTRATIVO
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const loginSection = $("login-section");
  const dashboardSection = $("dashboard-section");
  const loginForm = $("login-form");
  const loginMessage = $("login-message");

  let currentUser = null;
  let currentStatus = "aguardando";
  let currentApplication = null;

  const statusNames = {
    aguardando: "Aguardando",
    procedimento: "Em procedimento",
    aprovado: "Aprovados",
    reprovado: "Reprovados"
  };

  function message(element, text, error = false) {
    if (!element) return;
    element.textContent = text;
    element.style.color = error ? "#ff5555" : "#45d483";
  }

  function showLogin() {
    loginSection.hidden = false;
    dashboardSection.hidden = true;
  }

  function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
  }

  async function verifyAdmin(user) {
    const { data, error } = await supabaseClient
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      await supabaseClient.auth.signOut();
      throw new Error("Esta conta não possui autorização administrativa.");
    }

    currentUser = user;
    showDashboard();
    await loadCounts();
    await loadApplications();
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "ENTRANDO...";

    message(loginMessage, "");

    const email = $("admin-email").value.trim();
    const password = $("admin-password").value;

    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      await verifyAdmin(data.user);
    } catch (error) {
      message(loginMessage, error.message || "Não foi possível entrar.", true);
    } finally {
      button.disabled = false;
      button.textContent = "ENTRAR NO PAINEL";
    }
  });

  async function loadCounts() {
    for (const status of Object.keys(statusNames)) {
      const { count, error } = await supabaseClient
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("status", status);

      const counter = $(`count-${status}`);

      if (counter) {
        counter.textContent = error ? "—" : count;
      }
    }
  }

  function createElement(tag, className, content) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;

    return element;
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("pt-BR");
  }

  async function loadApplications() {
    const list = $("applications-list");
    const title = $("current-list-title");

    title.textContent = statusNames[currentStatus];
    list.replaceChildren(
      createElement("p", "loading-message", "Carregando inscrições...")
    );

    const { data, error } = await supabaseClient
      .from("applications")
      .select("id, first_name, second_name, age, status, created_at")
      .eq("status", currentStatus)
      .order("created_at", { ascending: true });

    list.replaceChildren();

    if (error) {
      list.append(
        createElement("p", "error-message", "Erro ao carregar inscrições.")
      );
      return;
    }

    if (!data || data.length === 0) {
      list.append(
        createElement("p", "empty-message", "Nenhuma inscrição nesta categoria.")
      );
      return;
    }

    data.forEach((application) => {
      const card = createElement("article", "application-card");

      const name = createElement(
        "h3",
        "",
        `${application.first_name} ${application.second_name}`
      );

      const age = createElement("p", "", `Idade: ${application.age} anos`);
      const date = createElement(
        "p",
        "",
        `Enviada em: ${formatDate(application.created_at)}`
      );

      const button = createElement(
        "button",
        "analyze-button",
        "ANALISAR INSCRIÇÃO"
      );

      button.type = "button";
      button.addEventListener("click", () => {
        loadApplicationDetails(application.id);
      });

      card.append(name, age, date, button);
      list.append(card);
    });
  }

  function addDetail(container, label, value) {
    const group = createElement("div", "detail-group");
    const heading = createElement("strong", "", label);
    const paragraph = createElement("p", "", value || "Não informado");

    group.append(heading, paragraph);
    container.append(group);
  }

  async function loadApplicationDetails(id) {
    const container = $("candidate-details");

    container.replaceChildren(
      createElement("p", "loading-message", "Carregando inscrição...")
    );

    const { data, error } = await supabaseClient
      .from("applications")
      .select("*")
      .eq("id", id)
      .single();

    container.replaceChildren();

    if (error || !data) {
      container.append(
        createElement("p", "error-message", "Não foi possível abrir esta inscrição.")
      );
      return;
    }

    currentApplication = data;

    container.append(
      createElement(
        "h2",
        "",
        `${data.first_name} ${data.second_name}`
      )
    );

    addDetail(container, "Idade", `${data.age} anos`);
    addDetail(container, "Sexo", data.sex);
    addDetail(container, "WhatsApp", data.whatsapp);
    addDetail(container, "Motivação", data.motivation);
    addDetail(container, "Qualidades", data.qualities);
    addDetail(
      container,
      "Disponibilidade para chamadas",
      data.call_availability ? "Sim" : "Não"
    );
    addDetail(container, "Data da inscrição", formatDate(data.created_at));
    addDetail(container, "Situação", statusNames[data.status]);

    const notesLabel = createElement("label", "notes-label", "Observações administrativas");

    const notes = document.createElement("textarea");
    notes.className = "admin-notes";
    notes.placeholder = "Escreva observações internas sobre o candidato...";
    notes.value = data.admin_notes || "";

    container.append(notesLabel, notes);

    if (data.status === "aguardando") {
      addAction(
        container,
        "MOVER PARA EM PROCEDIMENTO",
        "primary-action",
        () => updateStatus(data.id, "procedimento", notes.value)
      );

      addAction(
        container,
        "REPROVAR INSCRIÇÃO",
        "danger-action",
        () => updateStatus(data.id, "reprovado", notes.value)
      );
    }

    if (data.status === "procedimento") {
      addAction(
        container,
        "CHAMAR NO WHATSAPP",
        "whatsapp-action",
        () => openWhatsApp(data)
      );

      addAction(
        container,
        "APROVAR CANDIDATO",
        "primary-action",
        () => updateStatus(data.id, "aprovado", notes.value)
      );

      addAction(
        container,
        "REPROVAR CANDIDATO",
        "danger-action",
        () => updateStatus(data.id, "reprovado", notes.value)
      );
    }

    if (data.status === "aprovado" || data.status === "reprovado") {
      addAction(
        container,
        "SALVAR OBSERVAÇÕES",
        "primary-action",
        () => saveNotes(data.id, notes.value)
      );
    }
  }

  function addAction(container, label, className, callback) {
    const button = createElement("button", className, label);
    button.type = "button";
    button.addEventListener("click", callback);
    container.append(button);
  }

  async function updateStatus(id, status, notes) {
    const confirmed = window.confirm(
      `Deseja realmente mover esta inscrição para "${statusNames[status]}"?`
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
      .from("applications")
      .update({
        status,
        admin_notes: notes,
        reviewed_by: currentUser.id
      })
      .eq("id", id);

    if (error) {
      alert("Erro ao atualizar inscrição: " + error.message);
      return;
    }

    alert("Inscrição atualizada com sucesso!");

    currentApplication = null;
    $("candidate-details").replaceChildren();
    await loadCounts();
    await loadApplications();
  }

  async function saveNotes(id, notes) {
    const { error } = await supabaseClient
      .from("applications")
      .update({
        admin_notes: notes,
        reviewed_by: currentUser.id
      })
      .eq("id", id);

    if (error) {
      alert("Erro ao salvar observações: " + error.message);
      return;
    }

    alert("Observações salvas!");
  }

  function openWhatsApp(application) {
    const number = application.whatsapp.replace(/\D/g, "");

    if (!number) {
      alert("Número de WhatsApp inválido.");
      return;
    }

    const text = encodeURIComponent(
      `Olá, ${application.first_name}! Aqui é da equipe HZ Mods. Estamos entrando em contato sobre sua inscrição para administrador. Podemos conversar?`
    );

    window.open(
      `https://wa.me/${number}?text=${text}`,
      "_blank"
    );
  }

  document.querySelectorAll("[data-status]").forEach((tab) => {
    tab.addEventListener("click", async () => {
      currentStatus = tab.dataset.status;

      document.querySelectorAll("[data-status]").forEach((item) => {
        item.classList.remove("active");
      });

      tab.classList.add("active");

      $("candidate-details").replaceChildren();

      await loadApplications();
    });
  });

  $("refresh-button").addEventListener("click", async () => {
    await loadCounts();
    await loadApplications();
  });

  $("logout-button").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();

    currentUser = null;
    currentApplication = null;

    $("candidate-details").replaceChildren();
    showLogin();
  });

  async function initialize() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
      showLogin();
      return;
    }

    try {
      await verifyAdmin(data.session.user);
    } catch (error) {
      message(loginMessage, error.message, true);
      showLogin();
    }
  }

  initialize();
});
  
