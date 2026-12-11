import { defineConfig } from "cypress";

// Configurarea Cypress: unde pornește aplicația și unde sunt testele.
export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:5173", // adresa frontend-ului pornit cu `npm run dev`
    specPattern: "cypress/e2e/**/*.cy.ts", // aici caută Cypress fișierele de test
    supportFile: false, // nu folosim cod comun între teste
    video: false,
    viewportWidth: 1440,
    viewportHeight: 900,
  },
});
