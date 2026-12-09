// Zek Sites - Cloudflare Worker (serve sites + preview WhatsApp/OpenGraph)
const SUPABASE_URL = 'https://rtrigmekfyfvtwemtsyg.supabase.co';
const KEY = 'sb_publishable_1gmZCw_sTThUZHD4PcAM9Q_GkhcCfpo';
const VALIDO = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;
const H = { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Cache-Control': 'public, max-age=10, s-maxage=30' };

function esc(s) {
  return String(s == null ? '' : s).split('&').join('&amp;').split('"').join('&quot;').split('<').join('&lt;').split('>').join('&gt;');
}
function erro(t) {
  return new Response('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + t + '</title></head><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px"><div><h1 style="font-size:22px">' + t + '</h1><p style="color:#a3a3a3;font-size:12px;margin-top:16px">Feito com Zek Editor</p></div></body></html>', { status: 404, headers: H });
}
function entre(s, a, b) {
  var low = s.toLowerCase(), i = low.indexOf(a);
  if (i < 0) return '';
  i += a.length;
  var j = low.indexOf(b, i);
  if (j < 0) return '';
  return s.slice(i, j).trim();
}
function resumo(html) {
  var s = html, bi = s.toLowerCase().indexOf('<body');
  if (bi >= 0) { var be = s.indexOf('>', bi); if (be >= 0) s = s.slice(be + 1); }
  s = s.replace(/<(script|style)[^>]*>[^]*?<\/(script|style)>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
  return s;
}
function primeiraImagem(html) {
  var m = html.match(/<img[^>]+src=["'](https?:[^"']+)["']/i);
  return m ? m[1] : '';
}
async function rpc(fn, slug) {
  var r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_slug: slug }) });
  if (!r.ok) return null;
  return await r.json();
}

export default {
  async fetch(request) {
    var url = new URL(request.url);
    var parts = url.pathname.split('/').filter(Boolean);
    var nome = (parts[0] || '').toLowerCase();
    if (!VALIDO.test(nome)) return erro('Site nao encontrado');

    // Foto do preview: /nome/imagem.jpg
    if (parts.length >= 2 && parts[1].toLowerCase().indexOf('imagem') === 0) {
      var img = await rpc('ler_imagem', nome);
      if (!img) return new Response('sem imagem', { status: 404 });
      var b64 = String(img).replace(/^data:[^,]*,/, '');
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, { status: 200, headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=600' } });
    }

    var d = await rpc('ler_pagina', nome);
    if (!d || !d.html) return erro('Site nao encontrado');

    var html = d.html;
    var siteUrl = url.origin + '/' + nome;
    var titulo = (d.titulo && String(d.titulo).trim()) || entre(html, '<title>', '</title>') || nome;
    var descricao = (d.descricao && String(d.descricao).trim()) || resumo(html).slice(0, 180);

    // imagem do card: link informado (banco) > foto base64 (banco) > primeira imagem publica da pagina
    var imgUrl = d.imagem ? String(d.imagem) : (d.tem_imagem ? (siteUrl + '/imagem.jpg') : primeiraImagem(html));

    // remove og/twitter/description antigos para nao duplicar
    html = html.replace(/<meta[^>]+(?:property|name)\s*=\s*["'](?:og:[^"']*|twitter:[^"']*|description)["'][^>]*>\s*/gi, '');

    var tags = '';
    tags += '<meta name="description" content="' + esc(descricao) + '">';
    tags += '<meta property="og:type" content="website">';
    tags += '<meta property="og:site_name" content="' + esc(titulo) + '">';
    tags += '<meta property="og:title" content="' + esc(titulo) + '">';
    tags += '<meta property="og:description" content="' + esc(descricao) + '">';
    tags += '<meta property="og:url" content="' + esc(siteUrl) + '">';
    tags += '<meta name="twitter:title" content="' + esc(titulo) + '">';
    tags += '<meta name="twitter:description" content="' + esc(descricao) + '">';
    if (imgUrl) {
      tags += '<meta property="og:image" content="' + esc(imgUrl) + '">';
      tags += '<meta name="twitter:card" content="summary_large_image">';
      tags += '<meta name="twitter:image" content="' + esc(imgUrl) + '">';
    } else {
      tags += '<meta name="twitter:card" content="summary">';
    }

    var low = html.toLowerCase(), hi = low.indexOf('<head');
    if (hi >= 0) { var he = html.indexOf('>', hi); if (he >= 0) html = html.slice(0, he + 1) + tags + html.slice(he + 1); }
    else html = tags + html;

    return new Response(html, { headers: H });
  }
};
