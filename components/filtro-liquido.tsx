/**
 * A lente de vidro.
 *
 * O CSS puro entrega tinta, frost e aro especular — mas não dobra o que está
 * atrás. Dobrar exige deslocar pixels, e nenhuma das dez funções que
 * `backdrop-filter` aceita desloca pixel. A saída é um mapa de deslocamento
 * em SVG: um degradê que codifica o normal da borda (R = eixo X, G = eixo Y)
 * alimentando um `feDisplacementMap`.
 *
 * Isso só funciona no Chromium — Safari e Firefox não aceitam `url()` em
 * `backdrop-filter` e caem no frost do CSS, que continua legível. O filtro
 * fica aqui, e não num `@supports` no CSS, porque a referência `url()` precisa
 * existir no documento para o navegador resolver.
 */
export function FiltroLiquido() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: "absolute", pointerEvents: "none" }}
    >
      <defs>
        <filter
          id="refracao"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            result="mapa"
            href="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='90'%3E%3Cdefs%3E%3ClinearGradient id='x' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0' stop-color='%23ff0000'/%3E%3Cstop offset='0.5' stop-color='%23808080'/%3E%3Cstop offset='1' stop-color='%2300ff00'/%3E%3C/linearGradient%3E%3ClinearGradient id='y' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%230000ff'/%3E%3Cstop offset='0.5' stop-color='%23808080'/%3E%3Cstop offset='1' stop-color='%23ffff00'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='240' height='90' fill='url(%23x)'/%3E%3Crect width='240' height='90' fill='url(%23y)' style='mix-blend-mode:screen'/%3E%3Crect x='14' y='9' width='212' height='72' rx='36' fill='%23808080'/%3E%3C/svg%3E"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="mapa"
            scale="16"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
