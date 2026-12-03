// Corretor leve com diff para aprovação.
//
// Regra de ouro: NUNCA reescreve a frase do autor. Só mexe no que é
// objetivamente errado ou ruim de ouvir:
//  - espaço duplo, espaço antes de vírgula
//  - ponto final que falta no fim do parágrafo
//  - numero escrito com digito, quando é pequeno (1 -> um)
//  - reticências e travessões normalizados
//  - "vc", "pq", "q" e abreviações de zap
//  - CAIXA ALTA gritada no meio da frase (mantém siglas curtas)
//
// Se o texto estiver "destruído demais", o site avisa em vez de tentar consertar.

export type Mudanca = {
  de: string;
  para: string;
  motivo: string;
  /** posição no texto original */
  pos: number;
};

export type Correcao = {
  original: string;
  corrigido: string;
  mudancas: Mudanca[];
  /** true quando o texto tem tanto erro que corrigir viraria reescrever */
  destruido: boolean;
};

const ABREVIACOES: [RegExp, string, string][] = [
  [/\bvc\b/gi, "você", "abreviação de zap"],
  [/\bpq\b/gi, "porque", "abreviação de zap"],
  [/\btbm\b/gi, "também", "abreviação de zap"],
  [/\bq\b/gi, "que", "abreviação de zap"],
  [/\btd\b/gi, "tudo", "abreviação de zap"],
  [/\bmsm\b/gi, "mesmo", "abreviação de zap"],
  [/\bhrs?\b/gi, "horas", "abreviação"],
];

const NUMEROS: Record<string, string> = {
  "0": "zero",
  "1": "um",
  "2": "dois",
  "3": "três",
  "4": "quatro",
  "5": "cinco",
  "6": "seis",
  "7": "sete",
  "8": "oito",
  "9": "nove",
  "10": "dez",
};

export function corrigir(texto: string): Correcao {
  const mudancas: Mudanca[] = [];
  let saida = texto;
  let erros = 0;

  const registrar = (de: string, para: string, motivo: string, pos: number) => {
    if (de !== para) {
      mudancas.push({ de, para, motivo, pos });
      erros++;
    }
  };

  // 1. abreviações
  for (const [re, troca, motivo] of ABREVIACOES) {
    saida = saida.replace(re, (m) => {
      registrar(m, troca, motivo, 0);
      return troca;
    });
  }

  // 2. números pequenos por extenso — mas nunca em título numerado ("1 — ...")
  saida = saida
    .split("\n")
    .map((linha) => {
      if (ehTitulo(linha)) return linha;
      return linha.replace(/\b([0-9]|10)\b(?!\s*(anos?|horas?|minutos?|%|km|kg|ml|reais))/g, (m) => {
        const ext = NUMEROS[m];
        if (!ext) return m;
        registrar(m, ext, "número por extenso", 0);
        return ext;
      });
    })
    .join("\n");

  // 3. espaços errados
  saida = saida.replace(/[ \t]{2,}/g, () => {
    registrar("  ", " ", "espaço duplo", 0);
    return " ";
  });
  saida = saida.replace(/\s+([,.;:!?])/g, (_m, p) => {
    registrar(` ${p}`, p, "espaço antes de pontuação", 0);
    return p;
  });
  saida = saida.replace(/([,;:])(?=[^\s])/g, (_m, p) => {
    registrar(p, `${p} `, "espaço depois de pontuação", 0);
    return `${p} `;
  });

  // 4. reticências e travessão
  saida = saida.replace(/\.{3,}/g, () => {
    registrar("...", "…", "reticências unificadas", 0);
    return "…";
  });
  saida = saida.replace(/--/g, () => {
    registrar("--", "—", "travessão correto", 0);
    return "—";
  });

  // 5. parágrafo sem ponto final
  saida = saida.replace(/([^.!?…:;"')\]])(\n\s*\n|$)/g, (_m, letra, fim) => {
    registrar(letra + fim.trim(), letra + "." + fim, "ponto final faltando", 0);
    return letra + "." + fim;
  });

  // 6. CAIXA ALTA gritada — mas nunca em título (título em caixa alta é escolha dele)
  saida = saida
    .split("\n")
    .map((linha) => {
      if (ehTitulo(linha)) {
        // ainda assim, "E" solto no meio de título vira "e"
        return linha.replace(/\sE\s/g, " e ");
      }
      return linha.replace(/\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,}\b/g, (m) => {
        const baixa = m.toLowerCase();
        registrar(m, baixa, "caixa alta no meio da frase", 0);
        return baixa;
      });
    })
    .join("\n");

  // 7. primeira letra de cada parágrafo em maiúscula
  saida = saida.replace(/(^|\n\s*\n)([a-záéíóúâêôãõç])/g, (_m, antes, letra) => {
    const sobe = letra.toUpperCase();
    registrar(letra, sobe, "início de parágrafo em minúscula", 0);
    return antes + sobe;
  });

  saida = saida.replace(/[ \t]+$/gm, "");

  // "destruído demais": mais de 1 mudança a cada 60 caracteres
  const destruido = texto.length > 0 && erros > texto.length / 60 && erros > 8;

  return { original: texto, corrigido: saida, mudancas, destruido };
}

/** Diff palavra por palavra de verdade (LCS), para a tela de aprovação. */
export function diffLado(
  original: string,
  corrigido: string,
): { tipo: "igual" | "trocado"; de: string; para: string }[] {
  const cortar = (t: string) => t.split(/(\s+)/).filter((x) => x !== "");
  const a = cortar(original);
  const b = cortar(corrigido);

  // tabela LCS
  const n = a.length;
  const m = b.length;
  const tab: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      tab[i][j] = a[i] === b[j] ? tab[i + 1][j + 1] + 1 : Math.max(tab[i + 1][j], tab[i][j + 1]);
    }
  }

  const saida: { tipo: "igual" | "trocado"; de: string; para: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      saida.push({ tipo: "igual", de: a[i], para: b[j] });
      i++;
      j++;
    } else if (tab[i + 1][j] >= tab[i][j + 1]) {
      saida.push({ tipo: "trocado", de: a[i], para: "" });
      i++;
    } else {
      saida.push({ tipo: "trocado", de: "", para: b[j] });
      j++;
    }
  }
  while (i < n) saida.push({ tipo: "trocado", de: a[i++], para: "" });
  while (j < m) saida.push({ tipo: "trocado", de: "", para: b[j++] });

  // junta trechos trocados vizinhos num par só
  const junto: typeof saida = [];
  for (const p of saida) {
    const ultimo = junto[junto.length - 1];
    if (p.tipo === "trocado" && ultimo && ultimo.tipo === "trocado") {
      ultimo.de += p.de;
      ultimo.para += p.para;
    } else {
      junto.push({ ...p });
    }
  }
  return junto;
}

/**
 * Sugere o nome do áudio a partir do texto.
 * Reconhece títulos como "1 — SEJA MINHA VISÃO" ou "CRIAÇÃO, QUEDA E REDENÇÃO".
 */
export function sugerirNome(texto: string): { titulo: string; numero: number } {
  const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const l of linhas.slice(0, 8)) {
    // "1 — TÍTULO" / "1 - TÍTULO" / "1. TÍTULO"
    const comNumero = l.match(/^(\d{1,2})\s*[—\-.:)]\s*(.+)$/);
    if (comNumero) {
      return {
        numero: parseInt(comNumero[1], 10),
        titulo: bonito(comNumero[2]),
      };
    }
    // linha toda em caixa alta e curta = título
    if (l.length <= 80 && l === l.toUpperCase() && /[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,}/.test(l)) {
      return { numero: 0, titulo: bonito(l) };
    }
  }
  return { numero: 0, titulo: "" };
}

/** Linha que é título: numerada ("1 — X") ou curta e toda em caixa alta. */
export function ehTitulo(linha: string): boolean {
  const l = linha.trim();
  if (!l) return false;
  if (/^\d{1,2}\s*[—\-.:)]\s*\S/.test(l)) return true;
  const letras = l.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letras.length < 4) return false;
  return l === l.toUpperCase() && l.length <= 90;
}

function bonito(s: string): string {
  const limpo = s.replace(/[*_#]/g, "").trim();
  const conectores = new Set(["e", "de", "da", "do", "das", "dos", "a", "o", "as", "os", "em", "com", "por", "para"]);
  return limpo
    .toLowerCase()
    .replace(/(^|[\s—-]+)([a-záéíóúâêôãõç]+)/g, (_m, esp, palavra: string) => {
      const inicio = esp === "" || /—/.test(esp);
      if (inicio) return esp + palavra.charAt(0).toUpperCase() + palavra.slice(1);
      if (conectores.has(palavra)) return esp + palavra;
      return esp + palavra.charAt(0).toUpperCase() + palavra.slice(1);
    })
    .slice(0, 80);
}

/** Conta palavras e estima a duração falada. */
export function estimar(texto: string, velocidade = 1): { palavras: number; segundos: number } {
  const palavras = texto.trim().split(/\s+/).filter(Boolean).length;
  // fala calma em português: ~140 palavras por minuto
  const segundos = Math.round((palavras / 140) * 60 / velocidade);
  return { palavras, segundos };
}

export function tempoLegivel(seg: number): string {
  const m = Math.floor(seg / 60);
  const s = Math.round(seg % 60);
  return m > 0 ? `${m} min ${s}s` : `${s}s`;
}
