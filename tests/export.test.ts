import test from "node:test";
import assert from "node:assert/strict";

import { buildCatalog } from "../lib/rotation.ts";
import { buildCsv, buildM3U8, buildManifest } from "../lib/export.ts";
import { DEMO_ARTISTS, demoTracksFor, searchDemoArtists } from "../lib/demoCatalog.ts";
import type { RotationArtist } from "../lib/types.ts";

const artists: RotationArtist[] = DEMO_ARTISTS.slice(0, 2);
const tracksByArtist = Object.fromEntries(artists.map((a) => [a.id, demoTracksFor(a, 90)]));

function catalog() {
  return buildCatalog({ artists, tracksByArtist, history: {}, today: "2026-11-28" });
}

test("manifest do RiffSimp leva metadado, nunca áudio", () => {
  const manifest = buildManifest(catalog(), "teste");
  assert.equal(manifest.format, "riffsimp-manifest/v1");
  assert.equal(manifest.trackCount, 75);
  assert.equal(manifest.tracks.length, 75);
  for (const track of manifest.tracks) {
    assert.ok(track.title.length > 0);
    assert.ok(track.artist.length > 0);
    assert.ok(track.uri.length > 0);
    // nenhum campo aponta para arquivo de áudio
    assert.ok(!/\.(mp3|m4a|flac|wav|ogg)(\?|$)/i.test(track.uri), `uri de áudio: ${track.uri}`);
  }
});

test("manifest extrai videoId quando a fonte é YouTube", () => {
  const yt = {
    ...catalog(),
  };
  yt.entries = [
    {
      ...yt.entries[0],
      uri: "https://youtu.be/abc123XYZ_-",
      title: "vídeo",
    },
  ];
  const manifest = buildManifest(yt, "yt");
  assert.equal(manifest.tracks[0].videoId, "abc123XYZ_-");
});

test("M3U8 é playlist válida e uma linha EXTINF por faixa", () => {
  const m3u = buildM3U8(catalog(), "teste");
  const lines = m3u.split("\n");
  assert.equal(lines[0], "#EXTM3U");
  assert.equal(lines.filter((l) => l.startsWith("#EXTINF:")).length, 75);
  // cada EXTINF é seguida da URI da faixa
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].startsWith("#EXTINF:")) {
      assert.ok(lines[i + 1] && !lines[i + 1].startsWith("#"), "URI ausente depois do EXTINF");
    }
  }
});

test("CSV tem cabeçalho e 75 linhas de dados, com o motivo de cada faixa", () => {
  const csv = buildCsv(catalog());
  const lines = csv.split("\n");
  assert.equal(lines[0], "slot,artista,musica,album,duracao_ms,motivo,dias_desde_ultima,uri");
  assert.equal(lines.length, 76);
  assert.ok(lines.slice(1).every((l) => l.includes("FRESH_NEVER_SHOWN")));
});

test("CSV escapa aspas no nome da música", () => {
  const base = catalog();
  base.entries[0].title = 'Ele disse "oi"';
  const csv = buildCsv(base);
  assert.ok(csv.includes('"Ele disse ""oi"""'));
});

test("busca do demo filtra por nome e respeita o limite", () => {
  assert.ok(searchDemoArtists("").length <= 8);
  const found = searchDemoArtists("lab");
  assert.ok(found.every((a) => a.name.toLowerCase().includes("lab")));
  assert.ok(found.length >= 1);
  assert.ok(searchDemoArtists("zzzz-nao-existe").length === 0);
});

test("discografia do demo é determinística e tem tamanho pedido", () => {
  const a = demoTracksFor(DEMO_ARTISTS[0], 50);
  const b = demoTracksFor(DEMO_ARTISTS[0], 50);
  assert.equal(a.length, 50);
  assert.deepEqual(a.map((t) => t.id), b.map((t) => t.id));
  assert.deepEqual(a.map((t) => t.title), b.map((t) => t.title));
  assert.equal(new Set(a.map((t) => t.id)).size, 50, "sem id repetido");
  assert.ok(a.every((t) => t.cover?.startsWith("data:image/svg+xml")), "capa embutida, sem rede");
});
