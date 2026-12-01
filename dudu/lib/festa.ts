// Combo de aniversário: cada fase vale numa faixa de dias antes do dia 10.
import type { FaseFesta } from "./banco";

/** Dias até a festa (10 de dezembro). Negativo = já passou. */
export function diasParaFesta(agora = new Date()) {
  const hoje = new Date(
    agora.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })
  );
  const ano = hoje.getFullYear();
  const festa = new Date(ano, 11, 10, 23, 59, 59);
  if (hoje.getTime() > festa.getTime()) {
    const proxima = new Date(ano + 1, 11, 10, 23, 59, 59);
    return Math.ceil((proxima.getTime() - hoje.getTime()) / 86400000);
  }
  return Math.ceil((festa.getTime() - hoje.getTime()) / 86400000);
}

/** A fase que vale hoje: precisa estar ativa e o dia de hoje cair na faixa. */
export function faseDeHoje(fases: FaseFesta[], dias = diasParaFesta()) {
  const vivas = fases.filter((f) => f.ativo);
  if (!vivas.length) return null;
  const exata = vivas.find((f) => dias >= f.de_dias && dias <= f.ate_dias);
  if (exata) return exata;
  // se passou de todas as faixas, mostra a última
  const ultima = [...vivas].sort((a, b) => b.ate_dias - a.ate_dias)[0];
  return dias < ultima.de_dias ? ultima : null;
}
