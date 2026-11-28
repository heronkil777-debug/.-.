import { VitrineApp } from "./components/VitrineApp";
import { todayIn } from "../lib/quota.ts";
import { currentUser } from "../lib/session.ts";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await currentUser();
  const today = todayIn(user.timezone);

  const catalog = user.catalogs[today] ?? null;
  const relevant = new Set<string>([
    ...(catalog?.entries.map((e) => e.id) ?? []),
    ...Object.values(user.history).filter((h) => h.favorite).map((h) => h.trackId),
  ]);
  const history = Object.fromEntries(
    [...relevant].flatMap((id) => (user.history[id] ? [[id, user.history[id]] as const] : [])),
  );

  return (
    <VitrineApp
      initial={{
        today,
        timezone: user.timezone,
        artists: user.artists,
        settings: user.settings,
        catalog,
        history,
        configured: {
          spotify: Boolean(process.env.SPOTIFY_CLIENT_ID),
          youtube: Boolean(process.env.YOUTUBE_API_KEY),
        },
      }}
    />
  );
}
