import { linkWhatsApp } from "@/lib/dados";
import { IconeZap } from "./IconeZap";

export function ZapFlutuante() {
  return (
    <a
      className="zap-flutuante"
      href={linkWhatsApp("Oi, vim pelo site da Fornalha e queria fazer um pedido.")}
      target="_blank"
      rel="noopener"
      aria-label="Falar com a Fornalha no WhatsApp"
    >
      <IconeZap tamanho={20} />
      <span className="zap-flutuante__texto">Chamar no WhatsApp</span>
    </a>
  );
}
