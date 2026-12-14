
// ==========================================
// HZ MODS - PAINEL ADMINISTRATIVO
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const loginSection = $("login-section");
  const dashboardSection = $("dashboard-section");
  const loginForm = $("login-form");
  const loginMessage = $("login-message");
  const details = $("candidate-details");

  let currentUser = null;
  let currentStatus = "aguardando";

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

  function createElement(tag, className, content) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;

    return element;
  }

  function showLogin() {
    loginSection.hidden = false;
    dashboardSection.hidden = true;
  }

  function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("pt-BR");
  }

  // ==========================================
  // VERIFICAR ADMINISTRADOR
  // ==========================================

  async function verifyAdmin(user) {
    const { data, error } = await supabaseClient
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      await supabaseClient.auth.signOut();
      throw new Error(
        error?.message || "Esta conta não possui autorização administrativa."
      );
    }

    currentUser = user;

    showDashboard();

    await loadCounts();
    await loadApplications();
  }

  // ==========================================
  // LOGIN
  // ==========================================

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = loginForm.querySelector('button[type="submit"]');

    button.disabled = true;
    button.textContent = "ENTRANDO...";

    message(loginMessage, "");

    try {
      const email = $("admin-email").value.trim();
      const password = $("admin-password").value;

      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      await verifyAdmin(data.user);

    } catch (error) {
      message(loginMessage, error.message, true);

    } finally {
      button.disabled = false;
      button.textContent = "ENTRAR NO PAINEL";
    }
  });

  // ==========================================
  // CONTADORES
  // ==========================================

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

  // ==========================================
  // LISTAR INSCRIÇÕES
  // ==========================================

  async function loadApplications() {
    const list = $("applications-list");
    const title = $("current-list-title");

    if (!list || !title) {
      console.error("Elementos da lista não encontrados no admin.html.");
      return;
    }

    title.textContent = statusNames[currentStatus];

    list.replaceChildren(
      createElement("p", "loading-message", "Carregando inscrições...")
    );

    try {
      const { data, error } = await supabaseClient
        .from("applications")
        .select("id, first_name, second_name, age, status, created_at")
        .eq("status", currentStatus)
        .order("created_at", { ascending: true });

      if (error) throw error;

      list.replaceChildren();

      if (!data || data.length === 0) {
        list.append(
          createElement(
            "p",
            "empty-message",
            "Nenhuma inscrição nesta categoria."
          )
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

        const age = createElement(
          "p",
          "",
          `Idade: ${application.age} anos`
        );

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

        // TESTE DO CLIQUE E ABERTURA DOS DETALHES
        button.addEventListener("click", async () => {
          alert("CLIQUE DETECTADO!");

          await loadApplicationDetails(application.id);
        });

        card.append(name, age, date, button);
        list.append(card);
      });

    } catch (error) {
      console.error("Erro ao carregar inscrições:", error);

      list.replaceChildren(
        createElement(
          "p",
          "error-message",
          "Erro ao carregar inscrições: " + error.message
        )
      );
    }
  }

  // ==========================================
  // EXIBIR DETALHES
  // ==========================================

  function addDetail(container, label, value) {
    const group = createElement("div", "detail-group");

    group.append(
      createElement("strong", "", label),
      createElement("p", "", value || "Não informado")
    );

    container.append(group);
  }

  async function loadApplicationDetails(id) {
    console.log("Abrindo inscrição:", id);

    if (!details) {
      alert("ERRO: O elemento candidate-details não existe no HTML.");
      return;
    }

    details.hidden = false;

    details.replaceChildren(
      createElement(
        "p",
        "loading-message",
        "Carregando inscrição..."
      )
    );

    details.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    try {
      const { data, error } = await supabaseClient
        .from("applications")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      if (!data) {
        throw new Error("Inscrição não encontrada.");
      }

      details.replaceChildren();

      details.append(
        createElement(
          "h2",
          "",
          `${data.first_name} ${data.second_name}`
        )
      );

      addDetail(details, "Idade", `${data.age} anos`);
      addDetail(details, "Sexo", data.sex);
      addDetail(details, "WhatsApp", data.whatsapp);
      addDetail(details, "Motivação", data.motivation);
      addDetail(details, "Qualidades", data.qualities);

      addDetail(
        details,
        "Disponibilidade para chamadas",
        data.call_availability ? "Sim" : "Não"
      );

      addDetail(
        details,
        "Data da inscrição",
        formatDate(data.created_at)
      );

      addDetail(
        details,
        "Situação",
        statusNames[data.status] || data.status
      );

      // OBSERVAÇÕES ADMINISTRATIVAS

      const notesLabel = createElement(
        "label",
        "notes-label",
        "Observações administrativas"
      );

      const notes = document.createElement("textarea");

      notes.className = "admin-notes";
      notes.placeholder =
        "Escreva observações internas sobre o candidato...";

      notes.value = data.admin_notes || "";

      details.append(notesLabel, notes);

      // AÇÕES PARA AGUARDANDO

      if (data.status === "aguardando") {
        addAction(
          details,
          "MOVER PARA EM PROCEDIMENTO",
          "primary-action",
          () => updateStatus(data.id, "procedimento", notes.value)
        );

        addAction(
          details,
          "REPROVAR INSCRIÇÃO",
          "danger-action",
          () => updateStatus(data.id, "reprovado", notes.value)
        );
      }

      // AÇÕES PARA EM PROCEDIMENTO

      if (data.status === "procedimento") {
        addAction(
          details,
          "CHAMAR NO WHATSAPP",
          "whatsapp-action",
          () => openWhatsApp(data)
        );

        addAction(
          details,
          "APROVAR CANDIDATO",
          "primary-action",
          () => updateStatus(data.id, "aprovado", notes.value)
        );

        addAction(
          details,
          "REPROVAR CANDIDATO",
          "danger-action",
          () => updateStatus(data.id, "reprovado", notes.value)
        );
      }

      // AÇÕES PARA APROVADOS E REPROVADOS

      if (
        data.status === "aprovado" ||
        data.status === "reprovado"
      ) {
        addAction(
          details,
          "SALVAR OBSERVAÇÕES",
          "primary-action",
          () => saveNotes(data.id, notes.value)
        );
      }

      console.log("Inscrição carregada com sucesso:", data);

    } catch (error) {
      console.error("Erro ao abrir inscrição:", error);

      details.replaceChildren(
        createElement(
          "p",
          "error-message",
          "Não foi possível abrir a inscrição: " + error.message
        )
      );
    }
  }

  // ==========================================
  // CRIAR BOTÕES DE AÇÃO
  // ==========================================

  function addAction(container, label, className, callback) {
    const button = createElement("button", className, label);

    button.type = "button";
    button.addEventListener("click", callback);

    container.append(button);
  }

  // ==========================================
  // ALTERAR STATUS
  // ==========================================

  async function updateStatus(id, status, notes) {
    const confirmed = window.confirm(
      `Deseja realmente mover esta inscrição para "${statusNames[status]}"?`
    );

    if (!confirmed) return;

    try {
      const { error } = await supabaseClient
        .from("applications")
        .update({
          status: status,
          admin_notes: notes,
          reviewed_by: currentUser.id
        })
        .eq("id", id);

      if (error) throw error;

      alert("Inscrição atualizada com sucesso!");

      details.replaceChildren();
      details.hidden = true;

      await loadCounts();
      await loadApplications();

    } catch (error) {
      alert("Erro ao atualizar inscrição: " + error.message);
    }
  }

  // ==========================================
  // SALVAR OBSERVAÇÕES
  // ==========================================

  async function saveNotes(id, notes) {
    try {
      const { error } = await supabaseClient
        .from("applications")
        .update({
          admin_notes: notes,
          reviewed_by: currentUser.id
        })
        .eq("id", id);

      if (error) throw error;

      alert("Observações salvas!");

    } catch (error) {
      alert("Erro ao salvar observações: " + error.message);
    }
  }

  // ==========================================
  // WHATSAPP
  // ==========================================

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

  // ==========================================
  // FILTROS DE STATUS
  // ==========================================

  document.querySelectorAll("[data-status]").forEach((tab) => {
    tab.addEventListener("click", async () => {
      currentStatus = tab.dataset.status;

      document.querySelectorAll("[data-status]").forEach((item) => {
        item.classList.remove("active");
      });

      tab.classList.add("active");

      details.replaceChildren();
      details.hidden = true;

      await loadApplications();
    });
  });

  // ==========================================
  // ATUALIZAR
  // ==========================================

  $("refresh-button").addEventListener("click", async () => {
    await loadCounts();
    await loadApplications();
  });

  // ==========================================
  // SAIR
  // ==========================================

  $("logout-button").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();

    currentUser = null;

    details.replaceChildren();
    details.hidden = true;

    showLogin();
  });

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  async function initialize() {
    try {
      if (typeof supabaseClient === "undefined") {
        throw new Error("Supabase não foi inicializado. Confira o config.js.");
      }

      const { data, error } = await supabaseClient.auth.getSession();

      if (error) throw error;

      if (!data.session) {
        showLogin();
        return;
      }

      await verifyAdmin(data.session.user);

    } catch (error) {
      console.error("Erro na inicialização:", error);
      message(loginMessage, error.message, true);
      showLogin();
    }
  }

  initialize();
});
          
