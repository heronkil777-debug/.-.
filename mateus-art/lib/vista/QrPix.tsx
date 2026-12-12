"use client";

import { useEffect, useState } from "react";
import { chaveValida, normalizarChave, pixCopiaECola } from "../pix";

/* QR do Pix desenhado a partir da própria chave.
   Sem imagem para subir e sem serviço de fora: se o Mateus trocar a chave
   no painel, o QR muda junto. */

export function QrPix({
  chave,
  tipoChave,
  titular,
  valor,
  pagador,
  tamanho = 232,
  comCodigo = false,
}: {
  chave: string;
  tipoChave: string;
  titular: string;
  valor?: number | null;
  pagador?: string;
  tamanho?: number;
  comCodigo?: boolean;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let vivo = true;
    if (!chaveValida(chave)) {
      setSvg(null);
      setCodigo("");
      return;
    }
    const texto = pixCopiaECola({
      chave: normalizarChave(chave, tipoChave),
      nome: titular || "RECEBEDOR",
      valor: valor && valor > 0 ? valor : null,
      descricao: "Comissao de arte",
      pagador: pagador?.trim() || undefined,
    });
    setCodigo(texto);

    (async () => {
      try {
        const QR = (await import("qrcode")).default;
        const desenho = await QR.toString(texto, {
          type: "svg",
          errorCorrectionLevel: "M",
          margin: 1,
          width: tamanho,
          /* fundo branco fixo: é o que garante a leitura na câmera, inclusive
             no tema escuro (a moldura do cartão vem do CSS, por fora) */
          color: { dark: "#14110f", light: "#ffffff" },
        });
        if (vivo) setSvg(desenho);
      } catch {
        if (vivo) setFalhou(true);
      }
    })();

    return () => {
      vivo = false;
    };
  }, [chave, tipoChave, titular, valor, pagador, tamanho]);

  if (!chaveValida(chave)) {
    return (
      <div className="qr-vazio">
        <span>QR code</span>
        <small>o Mateus cadastra a chave no painel e o QR aparece sozinho</small>
      </div>
    );
  }

  if (falhou) {
    return (
      <div className="qr-vazio">
        <span>QR code</span>
        <small>não carregou aqui — use a chave ao lado</small>
      </div>
    );
  }

  return (
    <div className="qr-pix">
      <div
        className="qr-pix-desenho"
        style={{ width: tamanho, height: tamanho }}
        aria-label="QR code do Pix"
        role="img"
        // o SVG vem da própria biblioteca, a partir do nosso texto
        dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
      >
        {svg ? null : <span className="fraco">gerando…</span>}
      </div>
      {comCodigo ? (
        <details className="qr-pix-codigo">
          <summary>ver o código copia e cola</summary>
          <code>{codigo}</code>
        </details>
      ) : null}
    </div>
  );
}
