import { expect } from "@playwright/test";
import { test } from "./fixtures/save.fixture";

test("captura externa via /save e detecta link já salvo", async ({
  page,
  savePage,
}) => {
  // Evita chamadas reais de rede para /api/metadata e /api/favicon
  await page.route("**/api/metadata**", (route) =>
    route.fulfill({
      status: 200,
      json: {
        title: "Exemplo Documentação",
        faviconUrl: null,
        finalUrl: "https://exemplo.com/artigo",
      },
    }),
  );

  // 1ª visita: salva o link
  await savePage.goto({
    url: "https://www.exemplo.com/artigo?utm_source=test",
    title: "Exemplo Inicial",
    source: "bookmarklet",
  });
  await expect(page.getByLabel("URL")).toHaveValue(
    "https://www.exemplo.com/artigo?utm_source=test",
  );
  await expect(page.getByLabel("Título")).toHaveValue("Exemplo Inicial");
  await savePage.saveLink();

  // Pós-salvar no modo bookmarklet exibe confirmação / botão fechar
  await expect(page.getByRole("button", { name: /fechar/i })).toBeVisible();

  // 2ª visita com mesma URL canônica (sem www e sem utm_source): deve mostrar "Já salvo" e "Atualizar Link"
  await page.goto("/save?url=https%3A%2F%2Fexemplo.com%2Fartigo&source=share");
  await expect(page.getByText("Já salvo")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Atualizar Link" }),
  ).toBeVisible();
});
