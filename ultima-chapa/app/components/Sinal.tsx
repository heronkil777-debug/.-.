import { restam, temHoje, lotePorNoite } from "@/lib/noite";

/**
 * O verde só aparece aqui: diz se ainda tem burger.
 * Quando o lote acaba, ele para de brilhar e passa a dizer a verdade —
 * sem inventar urgência, sem contador falso.
 */
export function Sinal({ comNumero = false }: { comNumero?: boolean }) {
  if (!temHoje) {
    return (
      <span className="sinal sinal--acabou">
        encerrado por hoje
      </span>
    );
  }

  return (
    <span className="sinal sinal--tem">
      {comNumero ? `restam ${restam} de ${lotePorNoite}` : "tem hoje"}
    </span>
  );
}
