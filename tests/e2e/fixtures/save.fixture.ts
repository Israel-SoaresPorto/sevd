import { test as base } from "@playwright/test";
import SavePage from "../pages/save.page";

type SaveFixtures = {
  savePage: SavePage;
};

export const test = base.extend<SaveFixtures>({
  savePage: async({ page }, use) => {
    const savePage = new SavePage(page);
    
    await use(savePage)
  }
});
