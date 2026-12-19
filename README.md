<p align="center">
  <img src="apps/web/public/icon.svg" alt="Ícone do SEVD" width="72" height="72" />
</p>

<h1 align="center">SEVD — Salvar e Ver Depois</h1>

<p align="center">
  Um aplicativo web instalável (PWA) para salvar, organizar e encontrar links para ler depois — rápido, privado e preparado para funcionar sem internet.
</p>

---

## O que é o SEVD?

O **SEVD** nasceu para resolver um problema simples: guardar links interessantes sem perdê-los em abas abertas, conversas consigo mesmo ou favoritos bagunçados.

Ele funciona no modelo **local-first**: tudo o que você salva fica armazenado diretamente no seu dispositivo. Não é preciso criar conta, fazer login nem depender de conexão para consultar, buscar ou editar seus links.

> [!NOTE]
> Privacidade por padrão: o navegador não faz requisições diretas a sites de terceiros para carregar fontes, analytics ou ícones. Quando ativado, o carregamento de título e favicon passa exclusivamente pela API do próprio SEVD.

## Funcionalidades

- **Captura rápida de qualquer lugar**
  - **Dentro do app:** formulário rápido para colar uma URL e salvar em segundos.
  - **Bookmarklet (desktop):** arraste um botão para a barra de favoritos do navegador e salve a página atual com um clique.
  - **Compartilhamento nativo (celular):** ao instalar o SEVD como PWA, ele aparece no menu *Compartilhar* do sistema operacional.
  - **Enriquecimento automático:** busca título e ícone da página em segundo plano sem travar o botão de salvar (e sem sobrescrever se você já estiver editando o título).
- **Organização simples e flexível**
  - **Caixa de Entrada (Inbox):** links recém-salvos sem categoria ficam agrupados para triagem posterior.
  - **Categorias personalizadas:** crie categorias com cor e ícone próprios; excluir uma categoria move seus links de volta para a Caixa de Entrada sem perder nada.
  - **Favoritos e Tags:** destaque links importantes e adicione até 5 tags curtas por item, com sugestões automáticas baseadas nos seus links ativos.
  - **Notas:** adicione anotações curtas (até 280 caracteres) para lembrar por que salvou o link.
- **Busca e visualização**
  - **Busca instantânea:** encontra links por título, domínio, nota ou tag, ignorando acentos e maiúsculas/minúsculas.
  - **Filtros combinados:** filtre por Caixa de Entrada, Favoritos, categoria, tags e ordenação (mais recentes, mais antigos ou ordem alfabética).
  - **Modos de exibição e tema:** alterne entre visualização em cards ou lista compacta, e entre tema claro, escuro ou automático do sistema.
- **Offline, instalável e com backup**
  - **Funciona offline:** instale como aplicativo no celular ou desktop e acesse toda a sua biblioteca sem internet.
  - **Backup e restauração:** exporte seus dados em **JSON** (para restauração completa com mesclagem inteligente sem duplicar links) ou em **Markdown** (para leitura e portabilidade).
  - **Proteção contra exclusão acidental:** opção de desfazer logo após excluir um link.

## Arquitetura

O projeto é organizado como um monorepo com três pacotes principais que operam na mesma origem em produção (Cloudflare Workers com Static Assets):

```text
sevd/
├── packages/
│   └── core/   → Regras de negócio puras, tipos, normalização de URL e validação de backup
├── apps/
│   ├── web/    → Interface PWA (React), banco local (IndexedDB) e serviços do cliente
│   └── api/    → API serverless (Hono) para extração segura de metadados e proxy de favicons
└── tests/e2e/  → Testes ponta a ponta com Playwright
```

Para detalhes técnicos de cada pasta, consulte os READMEs dedicados:

- [`packages/core`](./packages/core/README.md) — domínio, validações e algoritmos compartilhados.
- [`apps/web`](./apps/web/README.md) — aplicação PWA, rotas, camadas de frontend e banco local.
- [`apps/api`](./apps/api/README.md) — endpoints serverless, proteção contra SSRF e parser de HTML.

## Stack utilizada

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend (PWA)** | React 19, TypeScript, Vite, `vite-plugin-pwa` (Workbox), TanStack Router |
| **Interface e Estilo** | Tailwind CSS v4, shadcn/ui, Base UI, Lucide Icons |
| **Armazenamento Local** | IndexedDB via Dexie.js (`dexie-react-hooks`) e `localStorage` para preferências |
| **Backend Serverless** | Hono rodando em Cloudflare Workers (mesma origem do PWA) |
| **Validação e Domínio** | TypeScript puro + Zod (carregado sob demanda na importação de backup) |
| **Testes e Qualidade** | Vitest (`fake-indexeddb`, Testing Library), Playwright (E2E), ESLint e Prettier |

## Como rodar o projeto

### Pré-requisitos

- **Node.js** `>= 22` (veja `.nvmrc`)
- **pnpm** `10.x`

### Passo a passo

1. **Instale as dependências:**

   ```bash
   pnpm install
   ```

2. **Inicie o ambiente de desenvolvimento:**

   ```bash
   pnpm dev
   ```

   A aplicação web ficará disponível em `http://localhost:3000`, já integrada com as rotas `/api/*` via plugin de desenvolvimento.

> [!TIP]
> Para testar o build de produção rodando exatamente como no Cloudflare Workers (PWA estático + Worker da API na mesma origem), execute:
>
> ```bash
> pnpm preview
> ```

### Outros comandos úteis

| Comando | O que faz |
| :--- | :--- |
| `pnpm dev:web` | Inicia apenas o servidor de desenvolvimento do frontend (`apps/web`) |
| `pnpm dev:api` | Inicia apenas o Cloudflare Worker da API localmente via Wrangler |
| `pnpm build` | Gera o build de produção de todos os pacotes |
| `pnpm test` | Executa todos os testes unitários e de integração (Vitest) |
| `pnpm e2e` | Executa os testes ponta a ponta (Playwright) |
| `pnpm typecheck` | Verifica os tipos TypeScript em todo o monorepo |
| `pnpm lint` | Executa o ESLint (incluindo verificação das fronteiras de arquitetura) |
