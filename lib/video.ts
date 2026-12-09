// Extrai o código de 11 caracteres de um link do YouTube (watch, youtu.be, shorts, live, embed, m., music., com ou sem parâmetros).
// Também aceita o código puro. Devolve null se não for YouTube.
export function youtubeId(entrada: string | null | undefined): string | null {
  const s = String(entrada ?? '').trim();
  if (/^[\w-]{11}$/.test(s) && /[\d_A-Z-]/.test(s)) return s;   // código puro: tem de parecer código (dígito, maiúscula, _ ou -)
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const ok = (x: string | null | undefined) => (x && /^[\w-]{11}$/.test(x) && x !== 'videoseries' && x !== 'live_stream' ? x : null);
  if (host === 'youtu.be') return ok(u.pathname.split('/')[1]);
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const p = u.pathname.split('/').filter(Boolean);
    if (p[0] === 'watch') return ok(u.searchParams.get('v'));
    if (['embed', 'shorts', 'live', 'v'].includes(p[0])) return ok(p[1]);
  }
  return null;
}
