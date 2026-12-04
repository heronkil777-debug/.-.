import { configurado } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";

export async function GET() {
  if (!configurado) return Response.json({ configurado: false, papel: null });
  const papel = await lerPapel();
  const mesa = await campanhaDaMesa();
  return Response.json({ configurado: true, papel, temMesa: Boolean(mesa) });
}
