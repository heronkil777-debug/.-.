/**
 * Virada diária do catálogo.
 *
 * Roda para todos os usuários conhecidos: gera o catálogo do dia no fuso de cada
 * um e grava no histórico. Idempotente — se já existe o catálogo do dia, não
 * mexe (a não ser com --force).
 *
 * Uso:
 *   npm run rotate              # o dia de hoje, em cada fuso
 *   npm run rotate -- --force   # regera mesmo se já existir
 *   npm run rotate -- --user ID
 *
 * Cron no CachyOS (crontab -e), virando 00:05 no horário de Brasília:
 *   5 0 * * * cd /caminho/do/projeto && /usr/bin/npm run rotate >> data/rotate.log 2>&1
 */

import { buildCatalog } from "../lib/rotation.ts";
import { loadPools } from "../lib/pools.ts";
import { todayIn } from "../lib/quota.ts";
import { commitCatalogToHistory, listUsers, saveUser } from "../lib/store.ts";

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = args.includes("--user") ? args[args.indexOf("--user") + 1] : null;

  const users = (await listUsers()).filter((user) => (only ? user.id === only : true));
  if (users.length === 0) {
    console.log("nenhum usuário com artistas escolhidos");
    return;
  }

  let generated = 0;
  let skipped = 0;
  let failed = 0;

  for (const user of users) {
    const today = todayIn(user.timezone);
    if (user.artists.length === 0) {
      skipped += 1;
      continue;
    }
    if (user.catalogs[today] && !force) {
      console.log(`${user.id}: catálogo de ${today} já existe, seguindo`);
      skipped += 1;
      continue;
    }

    try {
      const pools = await loadPools(user.artists);
      const catalog = buildCatalog({
        artists: user.artists,
        tracksByArtist: pools.tracksByArtist,
        history: user.history,
        today,
        config: {
          catalogSize: user.settings.catalogSize,
          freshDays: user.settings.freshDays,
          repeatPct: user.settings.repeatPct,
          repeatFill: user.settings.repeatFill,
        },
      });

      commitCatalogToHistory(user, catalog);
      user.catalogs[today] = catalog;
      const days = Object.keys(user.catalogs).sort().reverse();
      for (const old of days.slice(60)) delete user.catalogs[old];
      await saveUser(user);

      console.log(
        `${user.id}: ${today} → ${catalog.entries.length} faixas ` +
          `(${catalog.diagnostics.fresh} inéditas, ${catalog.diagnostics.repeats} repetidas, ` +
          `${catalog.diagnostics.favorites} favoritas)`,
      );
      for (const note of catalog.diagnostics.notes) console.log(`  · ${note}`);
      generated += 1;
    } catch (error) {
      console.error(`${user.id}: falhou — ${(error as Error).message}`);
      failed += 1;
    }
  }

  console.log(`\nresumo: ${generated} gerado(s), ${skipped} pulado(s), ${failed} falha(s)`);
  if (failed > 0) process.exitCode = 1;
}

void main();
