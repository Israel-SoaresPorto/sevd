import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { FaviconAvatar } from "@/shared/components/favicon-avatar";

describe("FaviconAvatar", () => {
  it("exibe avatar para um domínio válido", () => {
    const { getByAltText } = render(
      <FaviconAvatar domain="google.com" faviconMode="proxy" faviconUrl="https://www.google.com" />
    );

    const imgElement = getByAltText("Favicon para google.com");
    expect(imgElement).toBeInTheDocument();
    expect(imgElement).toHaveAttribute("src", "/api/favicon?url=https%3A%2F%2Fwww.google.com");
  });

  it("exibe avatar para um domínio válido em modo local-only", () => {
    const { container, getByRole } = render(
      <FaviconAvatar domain="example.com" faviconMode="local-only" faviconUrl="https://example.com/favicon.ico" />
    );
    const imgElement = getByRole("img", { hidden: true });
    expect(imgElement).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(imgElement).toHaveTextContent("E");
  });

  it("exibe avatar local para um domínio inválido", () => {
    const { getByRole, getByAltText } = render(
      <FaviconAvatar domain="invalid-domain" faviconMode="proxy" faviconUrl="https://invalid-domain" />
    );

    fireEvent.error(getByAltText("Favicon para invalid-domain"));

    const imgElement = getByRole("img", { hidden: true });
    expect(imgElement).toBeInTheDocument();
    expect(imgElement).toHaveTextContent("I");
  });

  it("exibe avatar local com '?' para um domínio vazio", () => {
    const { getByRole } = render(
      <FaviconAvatar domain="" faviconMode="local-only" faviconUrl="https://example.com/favicon.ico" />
    );
    const imgElement = getByRole("img", { hidden: true });
    expect(imgElement).toBeInTheDocument();
    expect(imgElement).toHaveTextContent("?");
  });
});