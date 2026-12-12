/* Pix "copia e cola" — o texto que os bancos leem.
   A regra é a do Banco Central (EMV MPM): campos com tamanho + código,
   um CRC16 no fim. Sem isso o QR abre o banco e diz que é inválido.

   Aqui só se monta o texto. O QR é desenhado a partir dele em lib/vista. */

const crcTabela = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0x1021 ^ (c >>> 1) : c >>> 1;
    t[n] = c & 0xffff;
  }
  return t;
})();

/** CRC16-CCITT (0xFFFF), como o Pix exige. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc = (crc << 8) ^ crcTabela[((crc >>> 8) ^ texto.charCodeAt(i)) & 0xff];
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Monta um campo: id + tamanho (2 dígitos) + valor. */
const campo = (id: string, valor: string) =>
  `${id}${String(valor.length).padStart(2, "0")}${valor}`;

/** Tira acento e caractere que banco não aceita no nome do recebedor. */
export function limparNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, 25);
}

/** Tira máscara da chave: CPF/CNPJ só dígitos, telefone com +55, e-mail e
 *  chave aleatória como estão. */
export function normalizarChave(chave: string, tipo: string): string {
  const t = tipo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  const bruta = chave.trim();

  if (t.includes("cpf") || t.includes("cnpj") || t.includes("documento")) {
    const d = bruta.replace(/\D/g, "");
    return d.length === 11 || d.length === 14 ? d : bruta;
  }
  if (t.includes("telefone") || t.includes("celular") || t.includes("fone")) {
    let d = bruta.replace(/\D/g, "");
    if (d.length === 10 || d.length === 11) d = `55${d}`;
    return d ? `+${d}` : bruta;
  }
  if (t.includes("aleat")) {
    // a chave aleatória é um UUID; o banco lê com ou sem hífen
    return bruta;
  }
  return bruta;
}

export type DadosPix = {
  chave: string;
  nome: string;
  cidade?: string;
  valor?: number | null; // em reais; vazio = quem paga digita
  descricao?: string;
  pagador?: string; // nome do cliente; vai no campo 62-08 (quando o banco mostra)
  txid?: string; // identificador livre; "***" quando não há
};

/** Nome curto para o Pix: sem acento, no máximo 25 caracteres. */
export function nomeDoPagador(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 25);
}

/** Monta o "copia e cola" do Pix. */
export function pixCopiaECola({
  chave,
  nome,
  cidade = "BRASIL",
  valor,
  descricao,
  pagador,
  txid,
}: DadosPix): string {
  const conta =
    campo("00", "br.gov.bcb.pix") +
    campo("01", chave) +
    (descricao ? campo("02", descricao.slice(0, 40)) : "");

  let texto =
    campo("00", "01") + // versão do formato
    campo("26", conta) + // conta Pix
    campo("52", "0000") + // categoria: não informada
    campo("53", "986") + // moeda: real
    (valor && valor > 0 ? campo("54", valor.toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", limparNome(nome) || "RECEBEDOR") +
    campo("60", limparNome(cidade) || "BRASIL") +
    campo(
      "62",
      campo("05", (txid || "***").slice(0, 25)) +
        // 08 = nome do pagador. Não é obrigatório e cada banco decide mostrar,
        // mas quando mostra resolve "de quem é esse Pix" sem abrir conversa.
        (pagador ? campo("08", nomeDoPagador(pagador)) : ""),
    );

  texto += "6304";
  return texto + crc16(texto);
}

/** true quando a chave é a de exemplo do painel (não dá para gerar QR). */
export function chaveValida(chave: string): boolean {
  const c = (chave || "").trim();
  return Boolean(c) && c !== "troque-esta-chave-no-painel";
}
