import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPreferencesService } from "@/services/preferences.service";

describe("PreferencesService", () => {
    let service: ReturnType<typeof createPreferencesService>;

    beforeEach(() => {
        service = createPreferencesService();
    });

    it("atualiza as preferências do usuário corretamente", () => {
        const initialPreferences = service.getPreferences();

        const updatedPreferences = service.updatePreferences({ theme: "dark" });

        expect(updatedPreferences.theme).toBe("dark");
        expect(service.getPreferences()).toEqual(updatedPreferences);
        expect(service.getPreferences()).not.toEqual(initialPreferences);
    });

    it("notifica os ouvintes quando as preferências são atualizadas", () => {
        const listener = vi.fn();
        const unsubscribe = service.subscribe(listener);

        service.updatePreferences({ theme: "dark" });

        expect(listener).toHaveBeenCalled();
        unsubscribe();
    });

    it("desinscreve os ouvintes corretamente", () => {
        const listener = vi.fn();
        const unsubscribe = service.subscribe(listener);

        unsubscribe();

        service.updatePreferences({ theme: "dark" });

        expect(listener).not.toHaveBeenCalled();
    });
});