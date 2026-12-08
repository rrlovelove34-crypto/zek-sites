# Seguranca do Zek Editor

Resumo das protecoes ativas no projeto.

## Banco de dados (Supabase)
- **RLS (Row Level Security) ativo** nas tabelas `sites` e `zek_config`, com
  deny por padrao. Ninguem acessa as tabelas direto pela API publica.
- **Acesso direto revogado**: os papeis `anon`/`authenticated` nao tem mais
  nenhum privilegio direto nas tabelas (defesa em profundidade).
- Todo acesso passa por **funcoes** (`publicar_site`, `listar_sites`,
  `ler_site`, `excluir_site`...). As de **escrita exigem a chave de publicacao**.
- A **chave de publicacao** fica apenas no banco (protegida) e no navegador do
  operador. Nao esta em nenhum arquivo do projeto.

## Chaves
- A chave da API no editor e a **publishable/anon** do Supabase — feita para
  ficar publica. A seguranca real vem do RLS + verificacao de chave nas funcoes.
- Nenhuma chave secreta (service role, tokens) fica no codigo publicado.

## Funcoes de borda
- `baixar`: proxy de download. Bloqueia IPs internos/privados e de metadados
  (protecao contra SSRF). So retorna o arquivo como anexo.
- `gh` e `site`: **desativadas** (retornam 410) por nao serem mais usadas.

## Arquivos sensiveis
- Tudo que for sensivel vai na pasta `private/` (no `.gitignore`, nunca publicado).
- Este repositorio e **publico** (GitHub Pages): nunca coloque segredos fora de `private/`.

## Recomendado (proximos passos)
- Cabecalhos de seguranca (nosniff, X-Frame-Options, Referrer-Policy) nos sites
  servidos pela Vercel.
- Trocar a chave de publicacao periodicamente.
