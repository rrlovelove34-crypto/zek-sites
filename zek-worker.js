// ===== Zek Sites — Cloudflare Worker =====
// Serve os sites publicados (lidos do banco Supabase) em um endereco publico,
// renderizado, sem login. Nao precisa de token: cole no editor de Workers e Deploy.

const SUPABASE_URL = 'https://rtrigmekfyfvtwemtsyg.supabase.co';
const SUPABASE_CHAVE = 'sb_publishable_1gmZCw_sTThUZHD4PcAM9Q_GkhcCfpo';
const NOME_VALIDO = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;

const esc = (s) => String(s || '')
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;');

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Cache-Control': 'public, max-age=10, s-maxage=30',
};

function pagina(titulo, texto) {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px}
h1{font-size:22px;margin:0 0 8px}p{color:#a3a3a3;margin:0}b{color:#f97316}</style></head>
<body><div><h1>${titulo}</h1><p>${texto}</p><p style="margin-top:18px;font-size:12px">Feito com <b>Zek Editor</b></p></div></body></html>`;
}

function textoPuro(html) {
  return html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    let nome = url.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();

    if (!nome) {
      return new Response(pagina('Zek Sites', 'Aqui ficam os sites criados com o Zek Editor. Use o link que voce recebeu.'), { headers: HEADERS });
    }
    if (!NOME_VALIDO.test(nome)) {
      return new Response(pagina('Site nao encontrado', 'Confira o endereco digitado.'), { status: 404, headers: HEADERS });
    }

    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ler_pagina`, {
        method: 'POST',
        headers: { apikey: SUPABASE_CHAVE, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_slug: nome }),
      });
      if (!r.ok) throw new Error('supabase ' + r.status);
      const d = await r.json();
      if (!d || !d.html) {
        return new Response(pagina('Site nao encontrado', 'Este site ainda nao foi publicado.'), { status: 404, headers: HEADERS });
      }

      let html = d.html;
      const siteUrl = `${url.origin}/${nome}`;

      // remove cartoes antigos para nao duplicar
      html = html.replace(/<meta[^>]+(?:property|name)\s*=\s*["'](?:og:[^"']*|twitter:[^"']*|description)["'][^>]*>\s*/gi, '');

      const tituloPagina = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '';
      const titulo = (d.titulo || tituloPagina || nome).trim();
      const corpo = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [])[1] || html;
      const descricao = (d.descricao || textoPuro(corpo).slice(0, 160)).trim();

      const tags = [
        `<meta name="description" content="${esc(descricao)}">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:url" content="${esc(siteUrl)}">`,
        `<meta property="og:title" content="${esc(titulo)}">`,
        `<meta property="og:description" content="${esc(descricao)}">`,
        `<meta name="twitter:card" content="summary">`,
        `<meta name="twitter:title" content="${esc(titulo)}">`,
        `<meta name="twitter:description" content="${esc(descricao)}">`,
      ].join('\n');

      html = /<head[^>]*>/i.test(html)
        ? html.replace(/<head([^>]*)>/i, `<head$1>\n${tags}`)
        : tags + '\n' + html;

      return new Response(html, { headers: HEADERS });
    } catch (e) {
      return new Response(pagina('Nao foi possivel abrir o site', 'Tente de novo em alguns instantes.'), { status: 502, headers: HEADERS });
    }
  },
};
