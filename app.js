
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("application-form");
  const message = document.getElementById("form-message");
  const submitButton = form.querySelector('button[type="submit"]');
  const queueList = document.getElementById("queue-list");

  if (!window.supabase || typeof supabaseClient === "undefined") {
    message.textContent = "Erro ao carregar o sistema.";
    return;
  }

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#35d07f" : "#ed202b";
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  async function loadQueue() {
    queueList.innerHTML = "<p>Carregando fila...</p>";

    const { data, error } = await supabaseClient
      .from("public_queue")
      .select("candidate_name, status, created_at")
      .order("created_at", { ascending: true });

    if (error) {
      console.error("ERRO AO CARREGAR FILA:", error);
      queueList.innerHTML =
        '<p class="queue-empty">Não foi possível carregar a fila.</p>';
      return;
    }

    if (!data || data.length === 0) {
      queueList.innerHTML =
        '<p class="queue-empty">Nenhum candidato na fila no momento.</p>';
      return;
    }

    queueList.innerHTML = data.map((candidate, index) => {
      const andamento = candidate.status === "procedimento";

      return `
        <div class="queue-item">
          <div class="queue-position">#${index + 1}</div>
          <div class="queue-candidate">
            <strong>${escapeHTML(candidate.candidate_name)}</strong>
            <span class="queue-status ${andamento ? "in-progress" : "waiting"}">
              ${andamento ? "EM ANDAMENTO" : "AGUARDANDO"}
            </span>
          </div>
        </div>
      `;
    }).join("");
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    const originalText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = "ENVIANDO...";
    showMessage("Verificando sua inscrição...");

    const formData = new FormData(form);

    const application = {
      p_first_name: formData.get("first_name").trim(),
      p_second_name: formData.get("second_name").trim(),
      p_age: Number(formData.get("age")),
      p_sex: formData.get("sex"),
      p_whatsapp: formData.get("whatsapp").trim(),
      p_motivation: formData.get("motivation").trim(),
      p_qualities: formData.get("qualities").trim(),
      p_call_availability:
        formData.get("call_availability") === "true"
    };

    try {
      const { data, error } = await supabaseClient.rpc(
        "submit_hz_application",
        application
      );

      if (error) {
        console.error("ERRO NA INSCRIÇÃO:", error);
        showMessage("Não foi possível processar sua inscrição. Tente novamente.");
        return;
      }

      const messages = {
        aguardando: "Você já possui uma inscrição aguardando avaliação.",
        procedimento: "Sua inscrição já está em andamento.",
        aprovado: "Seu número já possui uma inscrição aprovada.",
        reprovado: "Você foi reprovado. Não é possível realizar uma nova inscrição.",
        duplicado: "Este número já possui uma inscrição cadastrada.",
        invalido: "Informe um número de WhatsApp válido."
      };

      if (data !== "sucesso") {
        showMessage(
          messages[data] || "Não foi possível realizar sua inscrição."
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
      console.error("ERRO:", error);
      showMessage("Erro de conexão. Tente novamente.");

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }
  });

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
      () => loadQueue()
    )
    .subscribe();
});
