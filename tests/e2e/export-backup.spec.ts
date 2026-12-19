import path from "node:path";
import { expect } from "@playwright/test";
import { test } from "./fixtures/save.fixture";

test("exportar backup JSON e reimportar exibindo banner de resumo", async ({
  savePage,
  page,
}, testInfo) => {
  await page.route("**/api/metadata**", (route) =>
    route.fulfill({ status: 502, json: { error: "fetch_failed" } }),
  );

  // 1. Salva 1 link para ter dados no backup
  await savePage.goto({
    url: "https://backup.exemplo.com",
    title: "Link Para Backup",
  });
  
  await savePage.saveLink()

  // 2. Vai para /settings e exporta JSON
  await page.goto("/settings");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/^sevd-backup-.*\.json$/);

  const backupPath = path.join(
    testInfo.outputDir,
    download.suggestedFilename(),
  );
  await download.saveAs(backupPath);

  // 3. Reimporta o mesmo arquivo (sem alterações → 0 criados · 0 atualizados · 1 ignorados)
  const fileInput = page.getByLabel("Selecionar arquivo de backup JSON");
  await fileInput.setInputFiles(backupPath);

  await expect(
    page.getByText("0 criados · 0 atualizados · 1 ignorados"),
  ).toBeVisible();
});
