
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#090909">
  <title>Painel Administrativo | HZ Mods</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>

  <header class="topbar">
    <a href="index.html" class="logo"><span>HZ</span> MODS</a>
    <span class="header-button">PAINEL ADMINISTRATIVO</span>
  </header>

  <main class="admin-page">

    <section id="login-section" class="admin-login">
      <span class="section-tag">ACESSO RESTRITO</span>
      <h2>PAINEL <span>ADMINISTRATIVO</span></h2>

      <p class="form-description">
        Entre com sua conta autorizada da equipe HZ Mods.
      </p>

      <form id="login-form" class="form-placeholder">
        <div class="form-group">
          <label for="admin-email">E-mail</label>
          <input id="admin-email" type="email" required placeholder="Seu e-mail">
        </div>

        <div class="form-group">
          <label for="admin-password">Senha</label>
          <input id="admin-password" type="password" required placeholder="Sua senha">
        </div>

        <button type="submit" class="primary-button submit-button">
          ENTRAR NO PAINEL
        </button>

        <p id="login-message" role="status"></p>
      </form>
    </section>

    <section id="dashboard-section" hidden>

      <div class="dashboard-heading">
        <div>
          <span class="section-tag">HZ MODS • ADMINISTRAÇÃO</span>
          <h2>GERENCIAR <span>INSCRIÇÕES</span></h2>
          <p>Selecione uma categoria para visualizar somente os candidatos daquele status.</p>
        </div>

        <button id="logout-button" class="header-button">SAIR</button>
      </div>

      <div class="status-tabs">
        <button class="status-tab active" data-status="aguardando">
          Aguardando <span id="count-aguardando">0</span>
        </button>

        <button class="status-tab" data-status="procedimento">
          Procedimento <span id="count-procedimento">0</span>
        </button>

        <button class="status-tab" data-status="aprovado">
          Aprovados <span id="count-aprovado">0</span>
        </button>

        <button class="status-tab" data-status="reprovado">
          Reprovados <span id="count-reprovado">0</span>
        </button>
      </div>

      <div class="admin-list-heading">
        <h3 id="current-list-title">AGUARDANDO</h3>
        <button id="refresh-button" class="header-button">ATUALIZAR</button>
      </div>

      <div id="applications-list">
        <p class="queue-empty">Carregando inscrições...</p>
      </div>

      <div id="candidate-details" hidden></div>

    </section>

  </main>

  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="config.js"></script>
  <script src="admin.js"></script>

</body>
</html>
  
