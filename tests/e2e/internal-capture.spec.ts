import { expect, test } from "@playwright/test";

test("captura interna preserva título digitado pelo usuário quando /api/metadata responde depois", async ({
  page,
}) => {
  let releaseMetadata!: () => void;
  const metadataGate = new Promise<void>((resolve) => {
    releaseMetadata = resolve;
  });

  await page.route("**/api/metadata**", async (route) => {
    await metadataGate;
    await route.fulfill({
      status: 200,
      json: {
        title: "Título Remoto Tardio",
        faviconUrl: null,
        finalUrl: "https://docs.exemplo.dev/guia",
      },
    });
  });

  await page.goto("/");
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Novo Link" })
    .click();

  const urlInput = page.getByLabel("URL");
  const titleInput = page.getByLabel("Título");
  const saveButton = page.getByRole("button", { name: "Salvar Link" });

  await urlInput.fill("https://docs.exemplo.dev/guia");

  // Botão Salvar disponível imediatamente, mesmo com metadata em andamento
  await expect(saveButton).toBeEnabled();

  // Usuário edita o título antes da resposta da API (marca isTitleDirty = true)
  await titleInput.fill("Meu Título Personalizado");

  // Libera resposta tardia de /api/metadata
  releaseMetadata();

  // Aguarda o indicador de busca sumir e confirma que o título do usuário foi preservado
  await expect(page.getByText("Buscando título da página...")).toBeHidden();
  await expect(titleInput).toHaveValue("Meu Título Personalizado");

  await saveButton.click();

  // Link salvo aparece no Dashboard com o título do usuário
  await expect(page.getByText("Meu Título Personalizado")).toBeVisible();
});
