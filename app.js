
// ======================================
// HZ MODS - PROCESSO SELETIVO
// ======================================

document.addEventListener("DOMContentLoaded", () => {
  console.log("HZ Mods - Sistema carregado!");

  // Navegação suave
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", event => {
      const target = document.querySelector(link.getAttribute("href"));

      if (target) {
        event.preventDefault();
        target.scrollIntoView({
          behavior: "smooth"
        });
      }
    });
  });
});
