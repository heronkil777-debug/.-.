import { cookies } from "next/headers";
import { COOKIE, MAX_IDADE, conferirSenha } from "@/lib/sessao";

/** Login do painel: uma senha só, guardada em ADMIN_SENHA. */
export async function POST(req: Request) {
  const corpo = (await req.json().catch(() => ({}))) as { senha?: string };
  const ok = conferirSenha(String(corpo.senha ?? ""));
  if (!ok) {
    // pequena espera: tentativa errada não vira metralhadora de chutes
    await new Promise((r) => setTimeout(r, 400));
    return Response.json({ erro: "Senha errada." }, { status: 401 });
  }
  const jarro = await cookies();
  jarro.set(COOKIE, ok.cookie, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_IDADE,
  });
  return Response.json({ ok: true });
}
