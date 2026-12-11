# Test Cypress UI-12 – rezervare validă student

## Ce este Cypress și ce rol are
Cypress este un program care deschide aplicația într-un browser real și repetă
singur pașii unui utilizator (click, scris în câmpuri, navigare), apoi verifică
automat rezultatul. Testele manuale din Testiny (ex. UI-12) devin astfel un
test automat care poate fi rulat oricând, în câteva secunde.

## Ce verifică testul UI-12
Un student autentificat poate rezerva o resursă: deschide pagina resursei,
completează scopul, apasă „Continuă cu rezervarea” și ajunge la `/reservations`.

Fișiere:
- `frontend/cypress.config.ts` – configurare (adresa aplicației, unde sunt testele)
- `frontend/cypress/e2e/ui-12-rezervare-valida.cy.ts` – testul, comentat pas cu pas

## Cum funcționează
Testul folosește `cy.intercept` pentru a simula răspunsurile backend-ului (mock):
utilizatorul autentificat, resursa, calendarul, cota și răspunsul la crearea
rezervării. Astfel nu are nevoie de backend și nu modifică baza de date.

Pașii: 1) deschide `/resources/1`; 2) scrie scopul; 3) apasă butonul;
4) verifică cererea trimisă către server (`resursa_id`, `scop`);
5) verifică redirecționarea la `/reservations`.

## Cum se rulează local
```
cd frontend
npm install
npm run dev          # într-un terminal, lasă-l pornit
npm run cy:open      # în alt terminal: fereastra Cypress, alegi E2E, Chrome, UI-12
# sau, fără fereastră:
npm run cy:run
```
