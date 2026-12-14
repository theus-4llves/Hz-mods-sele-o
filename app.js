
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
        '<p class="queue-empty">Erro ao carregar a fila. Atualize a página.</p>';
      return;
    }

    if (!data || data.length === 0) {
      queueList.innerHTML =
        '<p class="queue-empty">Nenhum candidato na fila no momento.</p>';
      return;
    }

    queueList.innerHTML = data.map((candidate, index) => {
      const andamento = candidate.status === "procedimento";
      const status = andamento ? "EM ANDAMENTO" : "AGUARDANDO";
      const classe = andamento ? "in-progress" : "waiting";

      return `
        <div class="queue-item">
          <div class="queue-position">#${index + 1}</div>
          <div class="queue-candidate">
            <strong>${escapeHTML(candidate.candidate_name)}</strong>
            <span class="queue-status ${classe}">${status}</span>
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
        console.error("ERRO NA INSCRIÇÃO:", error);

        if (error.code === "23505") {
          showMessage(
            "Este número de WhatsApp já possui uma inscrição cadastrada."
          );
        } else {
          showMessage(
            "Não foi possível enviar sua inscrição. Tente novamente."
          );
        }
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
