import { cookies } from "next/headers";
import { COOKIE } from "@/lib/sessao";

export async function POST() {
  const jarro = await cookies();
  jarro.delete(COOKIE);
  return Response.json({ ok: true });
}
