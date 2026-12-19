# `@sevd/api`

API serverless do SEVD construída com **Hono**, publicada como **Cloudflare Worker** na mesma origem do PWA (via *Workers Static Assets*, configurado em `wrangler.jsonc` na raiz do repositório).

Sua única responsabilidade é atuar como ponte segura para enriquecimento opcional de links (extração de título e favicon) e proxy de ícones, garantindo que o navegador do usuário nunca faça requisições diretas a sites de terceiros.

> [!IMPORTANT]
> **Fronteira de arquitetura (verificada via ESLint):** este pacote só pode importar `hono` e `@sevd/core`. Imports de `react`, `dexie` ou `@sevd/web` são proibidos.

## Estrutura de pastas e arquivos

```text
apps/api/
├── src/
│   ├── index.ts            # Instância Hono (/api), middleware originFilter e montagem das rotas
│   ├── lib/
│   │   ├── html-parser.ts  # Leitura limitada em streaming até </head> e extração de título/favicon
│   │   └── ssrf-guard.ts   # Validação anti-SSRF e fetch seguro com redirecionamento manual
│   └── routes/
│       ├── favicon.ts      # GET /api/favicon — proxy seguro de imagens de favicon
│       └── metadata.ts     # GET /api/metadata — extração de metadados HTML
└── tests/
    ├── app.test.ts         # Testes de roteamento, health e filtro de origem
    ├── smoke.test.ts       # Teste básico de inicialização
    ├── lib/                # Testes unitários de ssrf-guard e html-parser
    └── routes/             # Testes de integração das rotas /metadata e /favicon
```

## Endpoints

Todas as rotas estão montadas sob o prefixo `/api` e passam pelo middleware `originFilter`, que rejeita requisições iniciadas por outros sites (`Sec-Fetch-Site: cross-site`) com `403 Forbidden`.

| Método e Rota | Parâmetros | Descrição |
| :--- | :--- | :--- |
| `GET /api/health` | — | Health check simples; retorna `{ "status": "ok" }`. |
| `GET /api/metadata` | `?url=<http(s)>` | Busca o HTML da URL, extrai título e URL de favicon e retorna `{ title, faviconUrl, finalUrl }`. |
| `GET /api/favicon` | `?url=<http(s)>` | Faz proxy da imagem de favicon validando MIME type, tamanho máximo e cabeçalhos de segurança. |

### `GET /api/metadata` (`src/routes/metadata.ts`)

- **Limites:** timeout de `3000 ms` (`AbortSignal.timeout`), até `5` redirecionamentos (`MAX_HOPS = 5`) e leitura de no máximo `64 KB` (`65.536` bytes) do corpo HTML.
- **Validação de conteúdo:** aceita apenas `text/html` ou `application/xhtml+xml`.
- **Cache:**
  - Sucesso (`200`): `Cache-Control: public, max-age=3600, s-maxage=86400`
  - Erro: `Cache-Control: no-store`
- **Códigos de erro retornados:**

| Status HTTP | Código (`error`) | Motivo |
| :---: | :--- | :--- |
| `400` | `invalid_url` | Parâmetro `url` ausente ou esquema inválido |
| `403` | `blocked_url` | URL ou redirecionamento bloqueado pelo `ssrf-guard` |
| `415` | `not_html` | Resposta externa não é HTML/XHTML |
| `502` | `too_many_redirects` | Mais de 5 redirecionamentos consecutivos |
| `502` | `fetch_failed` | Erro de rede ou falha inesperada ao buscar a página |
| `504` | `timeout` | Tempo limite de 3 segundos excedido |

### `GET /api/favicon` (`src/routes/favicon.ts`)

- **Limites:** timeout de `2000 ms`, até `3` redirecionamentos (`MAX_HOPS = 3`) e limite de `256 KB` (`MAX_FAVICON_BYTES = 262.144` bytes), validado tanto pelo `Content-Length` quanto durante a leitura em streaming (`readCapped`).
- **Tipos aceitos:** qualquer `image/*` ou `application/octet-stream` quando o caminho terminar em `.ico` (convertido para `image/x-icon`).
- **Cabeçalhos de segurança (sucesso `200`):**
  - `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`
  - `X-Content-Type-Options: nosniff`
  - `Cache-Control: public, max-age=604800, s-maxage=2592000, immutable`
- **Falhas:** qualquer erro (URL inválida, SSRF, timeout, MIME inválido ou tamanho excedido) retorna `404` com corpo vazio e `Cache-Control: public, max-age=3600`, permitindo que o frontend exiba o avatar local de fallback.

## Módulos internos (`src/lib/`)

### `ssrf-guard.ts`

Protege o Worker contra ataques de SSRF (Server-Side Request Forgery) em toda requisição externa:

- **`assertSafeUrl(input)`**:
  - Exige URL `http:` ou `https:` válida (`isValidHttpUrl` de `@sevd/core`).
  - Permite apenas portas padrão (`""`, `80`, `443`).
  - Bloqueia hostnames reservados (`localhost`, `metadata.google.internal`) e sufixos internos (`.localhost`, `.local`, `.internal`).
  - Bloqueia faixas privadas/reservadas de IPv4 (`0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10`, `127.0.0.0/8`, `169.254.0.0/16`, `172.16.0.0/12`, `192.168.0.0/16`) e IPv6 (`::`, `::1`, IPv4-mapped `::ffff:0:0/96`, unique local `fc00::/7`, link-local `fe80::/10`).
- **`safeFetchWithRedirects(targetUrl, { maxHops, signal })`**:
  - Executa `fetch` com `redirect: 'manual'`.
  - Para cada redirecionamento (`301`, `302`, `303`, `307`, `308`), cancela o corpo anterior, resolve o cabeçalho `Location` relativo à URL atual e **revalida o novo destino** com `assertSafeUrl`.

### `html-parser.ts`

Parser HTML leve, sem dependências externas, otimizado para Cloudflare Workers:

- **`readHead(response)`**: lê o stream em chunks UTF-8 e interrompe assim que encontra `</head>` ou atinge `64 KB`, cancelando o restante do stream imediatamente.
- **`scan(html)`**: ignora comentários HTML e blocos `<script>`/`<style>`, extraindo:
  - Título na ordem de precedência: `og:title` → `twitter:title` → `<title>`, com decodificação de entidades HTML (nomeadas e numéricas), colapso de espaços e truncamento em `LIMITS.TITLE_MAX_LENGTH` (200).
  - Ícone na ordem de precedência: `rel="icon"` → `rel="shortcut icon"` → `rel="apple-touch-icon"`, resolvido em relação à `finalUrl`, com fallback para `/favicon.ico`.

## Integração e execução

- **Em desenvolvimento (`apps/web`):** o `vite.config.ts` usa `@hono/vite-dev-server` apontando para `apps/api/src/index.ts`, servindo `/api/*` na mesma porta (`3000`).
- **Em produção (Cloudflare Workers):** `apps/api/src/index.ts` exporta `export const app` e `export default app`. O arquivo `wrangler.jsonc` na raiz define `run_worker_first: ["/api/*"]` e entrega o build estático de `apps/web/dist` para todas as demais rotas.

### Scripts

Execute a partir da raiz do monorepo:

```bash
pnpm dev:api                        # Executa o Worker localmente com Wrangler
pnpm --filter @sevd/api test        # Roda os testes unitários e de rotas (Vitest)
pnpm --filter @sevd/api typecheck   # Verificação estrita de tipos (tsc)
```
