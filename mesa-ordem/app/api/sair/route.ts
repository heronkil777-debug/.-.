import { sair } from "@/lib/acesso";

export async function POST() {
  await sair();
  return Response.json({ ok: true });
}
