// Vozes disponíveis no Estúdio.
//
// Duas famílias:
//  - kokoro: melhor qualidade, roda no navegador via kokoro-js
//  - piper:  qualidade menor, mais variedade, roda via vits-web
//
// Em português o mundo grátis é pequeno — está tudo listado aqui, sem enfeite.

export type Familia = "kokoro" | "piper";

export type VozBase = {
  id: string;
  nome: string;
  familia: Familia;
  genero: "masculino" | "feminino";
  acento: "brasileiro" | "português";
  nota: string;
  /** peso aproximado do download, em MB */
  peso: number;
};

export const vozesBase: VozBase[] = [
  {
    id: "pm_alex",
    nome: "Alex",
    familia: "kokoro",
    genero: "masculino",
    acento: "brasileiro",
    nota: "Voz masculina brasileira, timbre médio. A mais neutra das três.",
    peso: 1,
  },
  {
    id: "pm_santa",
    nome: "Santa",
    familia: "kokoro",
    genero: "masculino",
    acento: "brasileiro",
    nota: "Masculina brasileira mais encorpada, boa para narração longa.",
    peso: 1,
  },
  {
    id: "pf_dora",
    nome: "Dora",
    familia: "kokoro",
    genero: "feminino",
    acento: "brasileiro",
    nota: "Feminina brasileira, clara e firme.",
    peso: 1,
  },
  {
    id: "pt_BR-faber-medium",
    nome: "Faber",
    familia: "piper",
    genero: "masculino",
    acento: "brasileiro",
    nota: "Masculina brasileira, som mais seco. Baixa sob demanda (~63 MB).",
    peso: 63,
  },
  {
    id: "pt_BR-edresson-low",
    nome: "Edresson",
    familia: "piper",
    genero: "masculino",
    acento: "brasileiro",
    nota: "Masculina brasileira, qualidade baixa mas timbre diferente. (~30 MB)",
    peso: 30,
  },
  {
    id: "pt_PT-tugão-medium",
    nome: "Tugão",
    familia: "piper",
    genero: "masculino",
    acento: "português",
    nota: "Masculina com sotaque de Portugal. Serve para comparar.",
    peso: 63,
  },
];

/** Timbres: mesma voz base, característica diferente. */
export type Timbre = {
  id: string;
  nome: string;
  /** semitons: negativo = mais grave */
  tom: number;
  /** multiplica a velocidade base */
  velocidade: number;
  descricao: string;
};

export const timbres: Timbre[] = [
  { id: "natural", nome: "Natural", tom: 0, velocidade: 1, descricao: "A voz como ela é." },
  {
    id: "grave",
    nome: "Grave e Pausada",
    tom: -2.5,
    velocidade: 0.88,
    descricao: "Mais grave e mais devagar. Base do estilo devocional.",
  },
  {
    id: "profundo",
    nome: "Narrador de Rádio",
    tom: -4,
    velocidade: 0.94,
    descricao: "Bem grave, ritmo firme. Cara de locução.",
  },
  {
    id: "clara",
    nome: "Macia e Clara",
    tom: 1.5,
    velocidade: 0.96,
    descricao: "Um pouco acima, mais leve. Boa para texto íntimo.",
  },
  {
    id: "direta",
    nome: "Direto ao Ponto",
    tom: 0.5,
    velocidade: 1.1,
    descricao: "Rápida e seca. Para aviso curto de zap.",
  },
  {
    id: "solene",
    nome: "Solene Lenta",
    tom: -1.5,
    velocidade: 0.8,
    descricao: "Bem devagar, sem exagero no grave. Leitura de púlpito.",
  },
];

/** Configuração completa de geração. */
export type Ajustes = {
  vozId: string;
  timbreId: string;
  /** multiplica a velocidade final (0.7 a 1.3) */
  velocidade: number;
  /** semitons extras além do timbre (-6 a +6) */
  tom: number;
  /** pausa entre parágrafos, em segundos */
  pausaParagrafo: number;
  /** pausa entre frases, em segundos */
  pausaFrase: number;
  /** a cada quantas frases entra uma respiração (0 = desligado) */
  respiracaoCada: number;
  /** insere suspiro na primeira pausa longa */
  suspiro: boolean;
  /** normaliza o volume final (LUFS aproximado) */
  normalizar: boolean;
};

export const ajustesPadrao: Ajustes = {
  vozId: "pm_santa",
  timbreId: "grave",
  velocidade: 1,
  tom: 0,
  pausaParagrafo: 0.9,
  pausaFrase: 0.35,
  respiracaoCada: 2,
  suspiro: false,
  normalizar: true,
};

export type Preset = {
  id: string;
  nome: string;
  descricao: string;
  ajustes: Partial<Ajustes>;
};

export const presets: Preset[] = [
  {
    id: "devocional",
    nome: "Devocional Solene",
    descricao: "Grave, lento, pausa longa. Para leitura bíblica e devocional.",
    ajustes: {
      timbreId: "grave",
      velocidade: 0.92,
      pausaParagrafo: 1.4,
      pausaFrase: 0.5,
      respiracaoCada: 2,
      suspiro: false,
    },
  },
  {
    id: "epica",
    nome: "Narração Épica",
    descricao: "Grave e firme, pausa média. Para história e crônica.",
    ajustes: {
      timbreId: "profundo",
      velocidade: 0.96,
      pausaParagrafo: 1.1,
      pausaFrase: 0.4,
      respiracaoCada: 3,
      suspiro: false,
    },
  },
  {
    id: "zap",
    nome: "Rápido Zap",
    descricao: "Direto, sem pausa longa. Para recado curto de grupo.",
    ajustes: {
      timbreId: "direta",
      velocidade: 1.12,
      pausaParagrafo: 0.45,
      pausaFrase: 0.18,
      respiracaoCada: 0,
      suspiro: false,
    },
  },
];

export function acharVoz(id: string): VozBase | undefined {
  return vozesBase.find((v) => v.id === id);
}

export function acharTimbre(id: string): Timbre {
  return timbres.find((t) => t.id === id) ?? timbres[0];
}
