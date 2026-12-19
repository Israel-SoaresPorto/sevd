import { expect } from "@playwright/test";
import { test } from "./fixtures/save.fixture";

test("excluir link no Dashboard e desfazer dentro de 5 segundos", async ({
  savePage,
  page,
}) => {
  await page.route("**/api/metadata**", (route) =>
    route.fulfill({ status: 502, json: { error: "fetch_failed" } }),
  );

  // Cria um link via /save para agilizar o setup
  await savePage.goto({
    url: "https://exemplo.com/deletar",
    title: "Link Para Excluir",
  });

  await savePage.saveLink();

  // Vai para o Dashboard
  await page.goto("/");
  const cardHeading = page.getByRole("link", { name: "Link Para Excluir" });
  await expect(cardHeading).toBeVisible();

  // Hover no card para habilitar os botões de ação
  await cardHeading.hover();
  await page
    .getByRole("button", { name: "Excluir link Link Para Excluir" })
    .click();

  // Link some da lista e toast com Desfazer aparece
  await expect(cardHeading).toBeHidden();
  const undoButton = page.getByRole("button", { name: "Desfazer" });
  await expect(undoButton).toBeVisible();

  // Clica em Desfazer antes dos 5 s
  await undoButton.click();

  // Link é restaurado na listagem
  await expect(cardHeading).toBeVisible();
});
