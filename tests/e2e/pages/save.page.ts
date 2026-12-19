import type { Locator, Page } from "@playwright/test";

export default class SavePage {
  readonly page: Page;
  readonly saveButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.saveButton = page.locator("button", { hasText: "Salvar Link" });
  }

  async goto(params: {
    url: string;
    title: string;
    text?: string;
    source?: string;
  }) {
    const urlParams = new URLSearchParams();

    urlParams.set("url", params.url);
    urlParams.set("title", params.title);

    if (params.text) {
      urlParams.set("text", params.text);
    }

    if (params.source) {
      urlParams.set("source", params?.source);
    }

    await this.page.goto(`/save?${urlParams.toString()}`);
  }

  async saveLink() {
    await this.saveButton.click();
  }
}
