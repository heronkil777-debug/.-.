import { buscarUm, configurado, inserir } from "@/lib/servidor/supa";
import { gravarPapel } from "@/lib/acesso";
import { semear } from "@/lib/semear";

/**
 * Abre a mesa pela primeira vez: cria a campanha, o código do mestre e as
 * fichas de exemplo. Serve uma vez só — depois a mesa já existe.
 */
export async function POST(req: Request) {
  if (!configurado) return Response.json({ erro: "Banco não configurado." }, { status: 503 });

  const corpo = (await req.json().catch(() => ({}))) as { nome?: string };
  const existente = await buscarUm<{ id: string }>("campanha?select=id&limit=1");
  if (existente) return Response.json({ erro: "A mesa já está aberta." }, { status: 409 });

  const nome = (corpo.nome ?? "Mesa do Joaquim").slice(0, 80);
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  const sortear = (tam: number) =>
    Array.from({ length: tam }, () => alfabeto[Math.floor(Math.random() * alfabeto.length)]).join("");
  const sortearMaiusculo = (tam: number) =>
    Array.from({ length: tam }, () =>
      "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)],
    ).join("");
  /* o código do mestre tem cara própria (MESTRE-XXXX-XXXX): de longe não se
     confunde com as seis letras minúsculas do código de uma ficha */
  const codigoDoMestre = () => `MESTRE-${sortearMaiusculo(4)}-${sortearMaiusculo(4)}`;

  // a campanha precisa dos dois códigos: o do mestre e o do convite dos jogadores
  const criada = await inserir<{ id: string; nome: string; codigo_mestre: string }[]>("campanha", {
    nome,
    codigo_mestre: codigoDoMestre(),
    codigo_convite: sortear(8),
  });
  if (!criada?.[0]) return Response.json({ erro: "Não consegui abrir a mesa." }, { status: 500 });

  await semear(criada[0].id);
  await gravarPapel({ tipo: "mestre" });
  return Response.json({ ok: true, campanha: criada[0] });
}
