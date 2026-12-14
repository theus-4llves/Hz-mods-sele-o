
// ==========================================
// HZ MODS - SISTEMA DE INSCRICOES
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("application-form");
  const message = document.getElementById("form-message");
  const submitButton = form.querySelector('button[type="submit"]');
  const queueList = document.getElementById("queue-list");

  // ==========================================
  // VERIFICAR CONEXAO
  // ==========================================

  if (!window.supabase || !window.supabase.createClient) {
    message.textContent = "Erro ao carregar o sistema. Atualize a página.";
    return;
  }

  if (typeof supabaseClient === "undefined") {
    message.textContent = "Erro na configuração do sistema.";
    return;
  }

  // ==========================================
  // MENSAGENS
  // ==========================================

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#35d07f" : "#ed202b";
  }

  // ==========================================
  // CARREGAR FILA PUBLICA
  // ==========================================

  async function loadQueue() {
    queueList.innerHTML = "<p>Carregando fila...</p>";

    const { data, error } = await supabaseClient
      .from("public_queue")
      .select("candidate_name, status, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      queueList.innerHTML =
        '<p class="queue-empty">Não foi possível carregar a fila.</p>';

      console.error("Erro na fila:", error);
      return;
    }

    if (!data || data.length === 0) {
      queueList.innerHTML = `
        <p class="queue-empty">
          Nenhum candidato na fila no momento.
        </p>
      `;
      return;
    }

    queueList.innerHTML = data.map((candidate, index) => {
      const status = candidate.status === "procedimento"
        ? "EM ANDAMENTO"
        : "AGUARDANDO";

      const statusClass = candidate.status === "procedimento"
        ? "in-progress"
        : "waiting";

      return `
        <div class="queue-item">
          <div class="queue-position">#${index + 1}</div>

          <div class="queue-candidate">
            <strong>${escapeHTML(candidate.candidate_name)}</strong>
            <span class="queue-status ${statusClass}">
              ${status}
            </span>
          </div>
        </div>
      `;
    }).join("");
  }

  // ==========================================
  // PROTEGER NOMES EXIBIDOS
  // ==========================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  // ==========================================
  // ENVIAR INSCRICAO
  // ==========================================

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const originalText = submitButton.textContent;

    submitButton.disabled = true;
    submitButton.textContent = "ENVIANDO...";
    showMessage("Enviando sua inscrição...");

    const formData = new FormData(form);

    const application = {
      first_name: formData.get("first_name").trim(),
      second_name: formData.get("second_name").trim(),
      age: Number(formData.get("age")),
      sex: formData.get("sex"),
      whatsapp: formData.get("whatsapp").trim(),
      motivation: formData.get("motivation").trim(),
      qualities: formData.get("qualities").trim(),
      call_availability:
        formData.get("call_availability") === "true"
    };

    try {
      const { error } = await supabaseClient
        .from("applications")
        .insert([application]);

      if (error) {
        console.error("Erro ao enviar inscrição:", error);

        showMessage(
          "Não foi possível enviar. Confira os dados e tente novamente."
        );
        return;
      }

      form.reset();

      showMessage(
        "Sua inscrição foi enviada com sucesso! Aguarde a avaliação da equipe HZ Mods.",
        true
      );

      await loadQueue();

    } catch (error) {
      console.error(error);
      showMessage("Erro de conexão. Tente novamente.");

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }
  });

  // ==========================================
  // ATUALIZACAO EM TEMPO REAL
  // ==========================================

  loadQueue();

  supabaseClient
    .channel("hz-mods-public-queue")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "public_queue"
      },
      () => {
        loadQueue();
      }
    )
    .subscribe();
});
