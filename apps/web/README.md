# `@sevd/web`

Aplicação web progressiva (PWA) local-first do SEVD, construída com **React 19**, **TypeScript**, **Vite**, **TanStack Router**, **Tailwind CSS v4**, **shadcn/ui** (com Base UI) e **Dexie.js** (IndexedDB).

Todas as operações principais (salvar, editar, excluir, buscar, filtrar e gerenciar categorias) rodam integralmente no navegador, sem depender da rede.

## Fronteiras de arquitetura

O código em `src/` é organizado em camadas com regras de importação estritas aplicadas pelo ESLint (`eslint.config.mjs` na raiz):

| Camada | Pode importar | Proibido |
| :--- | :--- | :--- |
| `src/shared/components` | `react`, `lucide-react`, `@sevd/core`, primitivos de UI | `dexie`, `@sevd/api`, `data`, `services`, `features` |
| `src/data` | `dexie`, `@sevd/core` | `react`, `services`, `features`, `ui`, `@sevd/api` |
| `src/services` | `@sevd/core`, `data`, `lib` | `react`, `features`, `ui`, `@sevd/api` |
| `src/features` | `react`, `@sevd/core`, `services`, `shared`, `lib` | `data/local/db` diretamente, `@sevd/api` |

> [!NOTE]
> O `vite.config.ts` referencia `../api/src/index.ts` apenas no plugin `@hono/vite-dev-server` para servir `/api/*` em desenvolvimento. Nenhum arquivo dentro de `src/` importa `@sevd/api`.

## Estrutura de pastas e arquivos

```text
apps/web/
├── public/                 # Ícones do PWA (SVG, PNG 192/512, maskable, apple-touch-icon, favicon)
├── src/
│   ├── main.tsx            # Ponto de entrada React e montagem do RouterProvider
│   ├── router.tsx          # Configuração do TanStack Router
│   ├── routeTree.gen.ts    # Árvore de rotas gerada automaticamente pelo TanStack Router plugin
│   ├── styles.css          # Tokens CSS, tema claro/escuro e diretivas Tailwind v4
│   ├── assets/             # Recursos estáticos importados pelo bundle (icon.svg)
│   ├── routes/             # Definição de rotas baseadas em arquivos e validação de search params
│   ├── features/           # Módulos funcionais (componentes de tela, hooks e estado)
│   ├── services/           # Casos de uso, regras transacionais e orquestração de dados
│   ├── data/               # Persistência local (Dexie/localStorage) e cliente HTTP (/api)
│   ├── shared/             # Componentes reutilizáveis, layouts, primitivos shadcn/ui e hooks globais
│   └── lib/                # Utilitários puros de navegador (bookmarklet, clipboard, download, datas, etc.)
├── tests/                  # Testes unitários e de integração (Vitest + fake-indexeddb + Testing Library)
├── index.html              # Shell HTML do SPA/PWA
├── vite.config.ts          # Vite, Tailwind, TanStack Router, Hono Dev Server e VitePWA (Workbox)
├── vitest.config.ts        # Configuração de testes (jsdom + setup)
├── tsr.config.json         # Configuração do gerador de rotas do TanStack Router
└── components.json         # Configuração do shadcn/ui
```

## Detalhamento das camadas

### `src/routes/` — Roteamento (TanStack Router)

Roteamento baseado em arquivos com search params tipados e *auto code splitting*:

| Arquivo | Rota | Função |
| :--- | :--- | :--- |
| `__root.tsx` | Raiz | Shell global: aplica tema, toast, banner de atualização do PWA e fallbacks de erro/404. |
| `_dashboard.tsx` | Layout | Layout principal com barra lateral (`DashboardSidebar`), barra de busca e captura rápida. |
| `_dashboard/index.tsx` | `/` | Listagem de bookmarks com suporte a search params (`?q=`, `?view=inbox\|favorites`, `?cat=`, `?tags=`). |
| `_dashboard/categories.tsx` | `/categories` | Tela de gerenciamento de categorias (criar, editar, excluir). |
| `save.tsx` | `/save` | Tela minimalista de captura externa (Web Share Target e bookmarklet), aceitando `?url=`, `?title=`, `?text=`, `?icon=`, `?source=bookmarklet\|share`. |
| `settings.tsx` | `/settings` | Configurações: preferências, backup/importação, bookmarklet, instalação do PWA e armazenamento persistente. |
| `-search-params.tsx` | — | Validadores e normalizadores dos search params (`validateDashboardSearchParams` e `validateSaveSearchParams`). |

### `src/features/` — Módulos de funcionalidade

Cada subpasta agrupa componentes, hooks, reducers e utilitários específicos de um domínio da interface:

- **`bookmarks/`**:
  - `components/`: `bookmarks-page.tsx`, `bookmarks-list.tsx`, `bookmark-card.tsx`, `bookmark-compact-row.tsx`, `bookmark-item-actions.tsx`, `bookmark-modal.tsx` e `bookmarks-empty-state.tsx`.
  - `hooks/use-bookmark-crud.ts`: encapsula criação, edição, alternância de favorito e exclusão com desfazer (undo).
- **`capture/`**:
  - `components/`: `capture-form.tsx` (formulário de captura interna/modal) e `external-capture-view.tsx` (fluxo `/save` para bookmarklet e compartilhamento nativo).
  - `hooks/`: `use-capture-form.ts`, `use-capture-form-options.ts` (categorias e sugestões de tags ativas) e `use-url-enrichment.ts` (busca metadados em `/api/metadata` em segundo plano respeitando `isTitleDirty`).
  - `reducers/capture-form.reducer.ts` e `types.ts`: máquina de estado do formulário de captura.
- **`categories/`**:
  - `components/`: `categories-page.tsx`, `category-form-modal.tsx` (seletor de cor e ícone) e `delete-category-dialog.tsx`.
  - `hooks/use-categories.ts`: listagem reativa (`useLiveQuery`) e ações de CRUD de categorias.
- **`dashboard/`**:
  - `components/dashboard-search-bar.tsx`: barra de busca com atalho de teclado.
  - `hooks/`: `use-dashboard-filters.ts`, `use-search-shortcut.ts` e `use-sidebar-data.ts` (contadores de todos, inbox, favoritos, categorias e tags ativas).
  - `utils/dashboard-filters.ts`: filtragem combinada (busca, view, categoria, tags) e ordenação (`newest`, `oldest`, `alpha`).
- **`preferences/`**:
  - `components/`: `settings-page.tsx`, `preferences-section.tsx` (tema, modo de visualização, ordenação, metadados e modo de favicon), `backup-section.tsx` (exportar JSON/Markdown e importar JSON), `bookmarklet-section.tsx`, `install-section.tsx` e `storage-section.tsx`.
  - `hooks/`: `use-preferences.ts`, `use-pwa-install.ts` e `use-storage-persistence.ts`.

### `src/services/` — Camada de serviços e regras de negócio

Orquestra transações no Dexie e mantém as invariantes do domínio sem acoplamento com React:

- **`capture.service.ts`**:
  - Salva ou atualiza bookmarks em transação (`rw`), deduplicando por `normalizedUrl` apenas entre ativos (`deletedAt === null`).
  - Implementa **ressurreição**: salvar novamente uma URL que existe como lápide (`deletedAt !== null`) reaproveita o mesmo `id` recomeçando do zero (`createdAt = updatedAt = now`, `deletedAt = null`, descartando metadados antigos e removendo lápides excedentes).
  - Solicita armazenamento persistente (`navigator.storage.persist()`) após o salvamento e dispara enriquecimento de metadados via `metadataClient`.
- **`bookmark.service.ts`**: listagem de ativos, edição, toggle de favorito, soft delete (`deletedAt = now`, atualizando `updatedAt`), restauração (undo) e sugestões de tags **apenas de links ativos**.
- **`category.service.ts`**:
  - Garante unicidade de nome (case-insensitive) apenas entre categorias ativas.
  - Ressuscita lápide ao recriar categoria com nome anteriormente excluído.
  - Remove fisicamente lápide conflitante na mesma transação ao renomear uma categoria.
  - Ao excluir uma categoria (soft delete), move todos os links ativos dela para `categoryId = null` e atualiza o `updatedAt` de cada link na mesma transação.
- **`backup.service.ts`**:
  - `exportBackupJson()`: gera `BackupPayloadV1` (incluindo lápides para manter histórico de sincronização/merge) e atualiza `lastBackupAt`.
  - `exportBackupMarkdown()`: exporta links ativos agrupados por Caixa de Entrada e Categorias.
  - Importação: carrega `@sevd/core/backup-schema` (Zod) sob demanda, valida o JSON, executa `sanitizePayload()` e `mergeBackup()` (LWW) e aplica o resultado em transação única no Dexie.
- **`preferences.service.ts`**: leitura e atualização das preferências do usuário com fallback para `DEFAULT_PREFERENCES`.

### `src/data/` — Persistência local e cliente remoto

- **`local/db.ts`**: classe `SevdDatabase` (Dexie, banco `sevd_db`, versão 1) com duas tabelas — **sem índices únicos (`&`)**, pois unicidade considera apenas registros com `deletedAt === null`:
  - `bookmarks`: `id, normalizedUrl, domain, categoryId, *tags, createdAt, updatedAt`
  - `categories`: `id, name, updatedAt`
- **`local/repositories/`**:
  - `bookmarks.ts` e `categories.ts`: wrappers tipados sobre as tabelas Dexie.
  - `preferences.ts`: leitura e gravação das preferências em `localStorage`.
- **`remote/metadata.ts`**: cliente `fetch` para `GET /api/metadata?url=...` com suporte a cancelamento (`AbortSignal`).

### `src/shared/` — Componentes compartilhados, layouts e hooks

- **`components/ui/`**: primitivos de interface gerados/adaptados com shadcn/ui e `@base-ui/react` (`alert-dialog`, `badge`, `button`, `card`, `combobox`, `dialog`, `dropdown-menu`, `field`, `input`, `input-group`, `label`, `native-select`, `separator`, `sheet`, `sidebar`, `skeleton`, `textarea`, `toast`, `tooltip`).
- **`components/layout/`**: `dashboard/dashboard-layout.tsx`, `dashboard/dashboard-sidebar.tsx`, `app-header.tsx`, `app-sidebar.tsx`, `minimal-capture-layout.tsx` e `logo.tsx`.
- **`components/`**: componentes de domínio puros e reutilizáveis — `category-combobox.tsx`, `favicon-avatar.tsx` (carrega via `/api/favicon` ou exibe inicial determinística quando em modo `local-only` ou erro), `icon-category.tsx`, `tag-badge.tsx`, `tag-chips.tsx`, `count.tsx`, `group-keydown.tsx`, `pwa-update-banner.tsx`, `not-found-fallback.tsx` e `route-error-fallback.tsx`.
- **`hooks/`**: `use-mobile.ts`, `use-modal.ts` e `use-theme.ts`.

### `src/lib/` — Utilitários do cliente

Helpers isolados para operações de navegador e formatação:

- `bookmarklet.ts`: gera o snippet `javascript:` do bookmarklet apontando para `/save?source=bookmarklet`.
- `capture.ts` e `category.ts`: normalização de dados de entrada para os serviços.
- `clipboard.ts`: cópia para a área de transferência com fallback.
- `date.ts`: formatação de datas em `pt-BR`.
- `download.ts`: disparo de download de arquivos JSON e Markdown.
- `pwa-install.ts`: gerenciamento do evento `beforeinstallprompt`.
- `storage-error.ts`: tratamento amigável de erros de cota/armazenamento (`QuotaExceededError`).
- `types.ts` e `utils.ts`: tipos auxiliares do frontend e utilitário de classes CSS (`cn`).

## Configuração de PWA (`vite.config.ts`)

- **Service Worker (Workbox):** `registerType: 'prompt'` — o app nunca recarrega sozinho; exibe `PwaUpdateBanner` para o usuário confirmar a atualização.
- **Proteção da API:** `navigateFallbackDenylist: [/^\/api\//]` garante que chamadas à API nunca caiam no fallback `/index.html`.
- **Web Share Target:** registrado no `manifest` apontando para `GET /save` com os parâmetros `title`, `text` e `url`.
- **Fontes locais:** usa `@fontsource-variable/inter` empacotado localmente, sem requisições a Google Fonts ou CDNs externos.

## Scripts

Execute a partir da raiz do monorepo (com `--filter @sevd/web`) ou dentro de `apps/web/`:

```bash
pnpm --filter @sevd/web dev              # Vite dev server na porta 3000 (com /api/* via Hono)
pnpm --filter @sevd/web build            # Build de produção em apps/web/dist
pnpm --filter @sevd/web preview          # Preview estático do Vite
pnpm --filter @sevd/web test             # Testes unitários e de integração (Vitest + fake-indexeddb)
pnpm --filter @sevd/web test:watch       # Vitest em modo watch
pnpm --filter @sevd/web typecheck        # Verificação de tipos (tsc --noEmit)
pnpm --filter @sevd/web lint             # ESLint do pacote
pnpm --filter @sevd/web format           # Prettier + ESLint --fix
pnpm --filter @sevd/web check            # Verificação de formatação (Prettier)
pnpm --filter @sevd/web generate-routes  # Regenera src/routeTree.gen.ts via TanStack Router CLI
```
