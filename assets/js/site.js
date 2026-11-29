/* Fornalha — interações mínimas. Sem pop-up, sem newsletter, sem rastreamento. */

/* Abas do cardápio: sem JS nada quebra — todos os grupos ficam visíveis. */
document.addEventListener("DOMContentLoaded", function () {
  var abas = document.querySelectorAll("[data-aba]");
  var grupos = document.querySelectorAll("[data-grupo]");
  if (abas.length === 0 || grupos.length === 0) return;

  function selecionar(chave) {
    abas.forEach(function (b) {
      b.setAttribute("aria-selected", String(b.dataset.aba === chave));
    });
    grupos.forEach(function (g) {
      var mostrar = chave === "tudo" || g.dataset.grupo === chave;
      g.hidden = !mostrar;
    });
  }

  abas.forEach(function (b) {
    b.addEventListener("click", function () {
      selecionar(b.dataset.aba);
      // mantém a aba escolhida na URL: dá para mandar o link direto no zap
      var url = new URL(window.location.href);
      if (b.dataset.aba === "tudo") url.searchParams.delete("categoria");
      else url.searchParams.set("categoria", b.dataset.aba);
      history.replaceState(null, "", url);
    });
  });

  var inicial = new URLSearchParams(window.location.search).get("categoria");
  if (inicial && document.querySelector('[data-aba="' + inicial + '"]')) selecionar(inicial);
});

/* Marca o link do menu da página atual. */
document.addEventListener("DOMContentLoaded", function () {
  var atual = window.location.pathname.replace(/\/index\.html$/, "/");
  document.querySelectorAll('.menu a[href]').forEach(function (a) {
    var caminho = new URL(a.href, window.location.href).pathname.replace(/\/index\.html$/, "/");
    if (caminho === atual) a.setAttribute("aria-current", "page");
  });
});
