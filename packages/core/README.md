# `@sevd/core`

Pacote central de domínio e lógica pura compartilhado entre o frontend (`@sevd/web`) e a API serverless (`@sevd/api`). Concentra todos os tipos, constantes, regras de validação, normalização, busca textual e algoritmos de sanitização/mesclagem de backup.

> [!IMPORTANT]
> **Fronteira de arquitetura (verificada via ESLint):** este pacote é estritamente puro. É proibido importar `react`, `dexie`, `hono`, `@sevd/web`, `@sevd/api` ou acessar globais de DOM (`window`, `document`). A única dependência de runtime é `zod`, isolada no subpath `./backup-schema`.

## Pontos de entrada (exports)

Definidos em `package.json`:

| Subpath | Arquivo | Uso |
| :--- | :--- | :--- |
| `@sevd/core` | `src/index.ts` | Tipos, constantes, erros e funções puras (zero dependência de `zod`) |
| `@sevd/core/backup-schema` | `src/schemas/backup.schema.ts` | Schemas Zod para validação estrutural de backups (carregado sob demanda na importação em `/settings`) |

## Estrutura de pastas e arquivos

```text
packages/core/
├── src/
│   ├── domain/
│   │   ├── constants.ts        # Limites do sistema, paletas, preferências padrão e parâmetros de rastreamento
│   │   ├── errors.ts           # Erros de domínio tipados
│   │   └── types.ts            # Interfaces e union types centrais do projeto
│   ├── schemas/
│   │   └── backup.schema.ts    # Validação Zod do formato BackupPayloadV1
│   ├── utils/
│   │   ├── normalizers.ts      # Normalização de texto (sem acentos) e truncamento
│   │   └── tags-normalizer.ts  # Limpeza, normalização e limite de tags
│   ├── backup-sanitizer.ts     # Sanitização de payloads importados e merge LWW
│   ├── color-hash.ts           # Cor determinística para categorias (hash djb2)
│   ├── index.ts                # Barrel file do entrypoint principal
│   ├── share-extractor.ts      # Extração de URL/título/nota do Web Share Target
│   ├── text-search.ts          # Busca textual insensível a acentos e caixa
│   ├── url-normalizer.ts       # Normalização canônica de URLs (deduplicação)
│   └── url-validator.ts        # Validação http(s) e extração de domínio
└── tests/                      # Testes unitários (Vitest) espelhando src/
```

## Detalhamento dos módulos

### `src/domain/`

- **`types.ts`**: define os contratos de dados de todo o SEVD:
  - `SyncFields`: campos comuns de rastreamento e soft delete (`id`, `createdAt`, `updatedAt`, `deletedAt`).
  - `Bookmark`: link salvo com `url`, `normalizedUrl`, `title`, `domain`, `faviconUrl?`, `note?`, `categoryId` (`string | null`), `tags: string[]` e `isFavorite`.
  - `Category`: categoria com `name`, `color: ColorToken` e `icon: CategoryIcon`.
  - `UserPreferences`: `theme`, `viewMode`, `sortBy`, `fetchMetadata`, `faviconMode` e `lastBackupAt`.
  - `BackupPayloadV1`: estrutura versionada (`version: 1`, `exportedAt`, `bookmarks`, `categories`).
  - `MetadataDTO`: resposta esperada da rota `/api/metadata` (`title`, `faviconUrl`, `finalUrl`).
  - `ColorToken` (8 cores) e `CategoryIcon` (24 ícones Lucide).
- **`constants.ts`**: fonte única da verdade para:
  - `LIMITS`: `TITLE_MAX_LENGTH` (200), `NOTE_MAX_LENGTH` (280), `CATEGORY_NAME_MAX_LENGTH` (50), `TAG_MAX_LENGTH` (20) e `MAX_TAGS_PER_BOOKMARK` (5).
  - `COLOR_TOKENS` e `CATEGORY_ICONS`.
  - `DEFAULT_PREFERENCES`.
  - `TRACKING_PARAM_PREFIX` (`utm_`) e `TRACKING_PARAM_EXACT_KEYS` (`fbclid`, `gclid`, `dclid`, `msclkid`, `twclid`, `igshid`, `mc_cid`, `mc_eid`, `ref`, `ref_src`, `si`).
- **`errors.ts`**: classes `InvalidUrlError` e `DuplicateNameError`.

### `src/schemas/`

- **`backup.schema.ts`**: schemas Zod (`syncFieldsBackupSchema`, `bookmarkBackupSchema`, `categoryBackupSchema`, `backupPayloadV1Schema`) que validam a estrutura de arquivos JSON importados antes da sanitização. Exportado separadamente em `@sevd/core/backup-schema` para não inflar o bundle inicial do app.

### `src/utils/`

- **`normalizers.ts`**:
  - `normalizeText(text)`: converte para minúsculas, remove diacríticos via `normalize('NFD')` e colapsa espaços múltiplos.
  - `truncateText(text, maxLength)`: limita o tamanho da string sem exceder `maxLength`.
- **`tags-normalizer.ts`**:
  - `removeHashtagPrefix(tag)`: remove `#`.
  - `normalizeTag(tag)`: remove `#`, aplica `trim()` e converte para minúsculas.
  - `limitTags(tags)`: recorta o array para `LIMITS.MAX_TAGS_PER_BOOKMARK` (5).

### Módulos na raiz de `src/`

- **`url-validator.ts`**:
  - `isValidHttpUrl(rawUrl)`: valida sintaxe via `URL` e aceita apenas esquemas `http:` e `https:`.
  - `extractDomain(rawUrl)`: retorna o hostname sem o prefixo `www.`; lança `InvalidUrlError` se inválida.
- **`url-normalizer.ts`**:
  - `normalizeUrl(rawUrl)`: gera a URL canônica usada na detecção de duplicatas e ressurreição de links excluídos. Executa:
    1. Validação `http`/`https` e padronização de protocolo para `https:` (removendo credenciais `username`/`password`).
    2. Remoção de `www.` no hostname e de portas padrão (`80`, `443`).
    3. Remoção de fragmentos (`#...`), preservando rotas de SPA (`#/` e `#!`).
    4. Remoção de parâmetros de rastreamento (`utm_*` e lista exata de `TRACKING_PARAM_EXACT_KEYS`).
    5. Ordenação alfabética dos query params restantes.
    6. Remoção de barras finais (`/`) no pathname.
- **`share-extractor.ts`**:
  - `extractShareTarget({ url, title, text })`: interpreta os parâmetros recebidos pelo Web Share Target (`/save`). Se `url` vier vazia, localiza a primeira URL `http(s)` dentro de `text`, remove pontuação final colada e transforma o restante do texto em `note` sanitizada (até 280 chars).
- **`text-search.ts`**:
  - `matchesQuery(target, query)`: verifica se `query` está contida em `target` usando `normalizeText()` (insensível a acentos, caixa e espaços extras).
- **`color-hash.ts`**:
  - `getDeterministicColor(name)`: calcula uma cor fixa da paleta (excluindo `zinc`) a partir do nome normalizado da categoria usando hash djb2.
- **`backup-sanitizer.ts`**:
  - `sanitizePayload(payload)`: limpa dados de backup importados — descarta bookmarks com URL inválida, recalcula `normalizedUrl`/`domain`, trunca campos acima dos limites, deduplica/limita tags, normaliza cores e ícones desconhecidos para fallback (`zinc` / `Folder`) e retorna um `SanitizationReport`.
  - `mergeBackup(local, imported)`: mescla categorias e bookmarks usando estratégia **Last Write Wins (LWW)** baseada em `updatedAt`:
    - Faz correspondência de categorias por `id` ou nome normalizado (gerando `categoryIdRemap` para atualizar referências dos bookmarks).
    - Faz correspondência de bookmarks por `id` ou `normalizedUrl`, preservando o menor `createdAt`.
    - Limpa referências órfãs: bookmarks apontando para categorias inexistentes ou com `deletedAt !== null` voltam para `categoryId = null` (Inbox).

## Scripts

Execute a partir da raiz do monorepo:

```bash
pnpm --filter @sevd/core test       # Roda todos os testes unitários (Vitest)
pnpm --filter @sevd/core typecheck  # Verificação estrita de tipos (tsc)
```
