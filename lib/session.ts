import { cookies } from "next/headers";

import { getUser, newUserId, saveUser, type UserState } from "./store.ts";

/**
 * Sessão.
 *
 * Sem NEXT_PUBLIC_AUTH_MODE=spotify o app roda em modo local: um cookie
 * anônimo identifica o usuário e o estado fica em data/state.json. É o modo
 * que funciona offline e sem cadastro.
 *
 * Com NextAuth/Spotify ligado, o mesmo userId passa a vir do provider — a
 * rotação não muda, só a origem da identidade.
 */

const COOKIE = "vitrine_uid";

export async function currentUser(): Promise<UserState> {
  const jar = await cookies();
  let uid = jar.get(COOKIE)?.value;

  if (!uid) {
    uid = newUserId();
    // cookie pode falhar em Server Component (somente leitura); nesse caso o
    // usuário é criado e o client manda o id na próxima requisição.
    try {
      jar.set(COOKIE, uid, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    } catch {
      /* Server Component: segue sem gravar cookie */
    }
  }

  return getUser(uid);
}

export async function currentUserId(): Promise<string> {
  const jar = await cookies();
  return jar.get(COOKIE)?.value ?? "anon";
}

export async function persist(user: UserState): Promise<void> {
  await saveUser(user);
}
