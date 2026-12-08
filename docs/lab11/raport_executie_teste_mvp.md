# Raport execuție plan de testare — Versiunea MVP (Laborator 11)

**Proiect:** Research Resource Manager (RRM)  
**Versiune testată:** Ramura Git `mvp` (commit `e1b43ad` — bazată pe `main` cu toate funcționalitățile MVP integrate)  
**Data execuției:** 08.12.2026  
**Mediu de testare:** Local — Windows 11, PostgreSQL 16 (`research_resource_manager`, migrat la `e5b3c9a7d104`), Python 3.14.3 / FastAPI + Uvicorn (`127.0.0.1:8000`), Node.js v23.8.0 / React 19 + Vite (`localhost:5173`), Google Chrome & Mozilla Firefox.  

---

## 1. Rezumat executiv

| Tip execuție | Total | Passed | Failed | Rată succes |
|---|---:|---:|---:|---:|
| **Teste automate Backend (`pytest`) pe `mvp`** | 91 | 91 | 0 | **100%** |
| **Teste automate E2E Frontend (Playwright) pe `mvp`** | 36 | 34 | 2 | **94.4%** |
| **Execuție live integrată Plan de Testare MVP (API + PostgreSQL + UI)** | 44 | 40 | 4 | **90.9%** |
| **Build & TypeCheck Frontend (`tsc && vite build`)** | 1 | 1 | 0 | **100%** |

**Bug-uri majore/medii identificate pe versiunea MVP (pentru tichete `Bug` în Jira):** **3 bug-uri reale** + 1 problemă de fragilitate în testul E2E `TF-10` (detaliate în Secțiunea 3).

---

## 2. Rezultate detaliate pe cazuri de test (Plan de testare Lab 9 → Testiny MVP Test Run)

### 2.1. Teste funcționale (`F-01` – `F-11`)

| ID | Titlu test | Status | Rezultat observat (dovezi execuție pe `mvp`) |
|---|---|---|---|
| **F-01** | Autentificare reușită | **PASSED** | `POST /api/auth/login` cu `student1@univ.ro` → `HTTP 200`, JWT primit + cookie `HttpOnly` setat; UI redirecționează în `/dashboard` (verificat live + Playwright `TF-02`). |
| **F-02** | Student creează rezervare | **PASSED** | `POST /api/reservations` pe resursă `DISPONIBILA` → `HTTP 201`, `id=18`, `stare=IN_ASTEPTARE`. |
| **F-03** | Conflict de interval | **PASSED** | Rezervare suprapusă pe același interval (`student1` peste rezervarea aprobată a `student2`) → `HTTP 409`, `code=reservation_conflict`. *(Vezi însă `BUG-MVP-02` pentru vizibilitatea în calendarul UI și `BUG-MVP-01` pentru concurență simultană.)* |
| **F-04** | Limită rezervări student (plafon 4) | **PASSED** | A 5-a rezervare activă respinsă de backend (`ReservationLimitExceededError`, verificat în `test_conflicts_and_quota`) și afișează `QuotaLimitModal` în UI (`TF-11` Playwright PASSED). |
| **F-05** | Aprobare cerere de către responsabil | **PASSED** | `POST /api/reservations/18/approve` cu `lab1@univ.ro` → `HTTP 200`, `stare=APROBATA`. |
| **F-06** | Respingere cu motiv | **PASSED** | `POST /api/reservations/{id}/reject?reason=...` → `HTTP 200`, `stare=RESPINSA`, motiv salvat; în UI respingerea fără motiv este blocată (`TR-04` Playwright PASSED). |
| **F-07** | Predare echipament (`handover`) | **PASSED** | `POST /api/reservations/18/handover?stare_initiala=VERIFICARE` → `HTTP 200`, `preluat_la` completat, `stare_predare=VERIFICARE`. |
| **F-08** | Predare dublă | **PASSED** | Repetarea `POST /api/reservations/18/handover` → `HTTP 400` (tranziție invalidă blocată). |
| **F-09** | Retur în stare Defect | **PASSED** | `POST /api/reservations/18/return?stare_echipament=DEFECTA` → `HTTP 200`, `rezervare=FINALIZATA`, `resursa.stare_tehnica=DEFECTA`, intrare creată automat în jurnalul tehnic (`TF-13` Playwright PASSED). |
| **F-10** | Jurnal tehnic nou | **PASSED** | `POST /api/technical-history` (`REPARATIE`, `stare_noua=DISPONIBILA`) → `HTTP 201`, autor și timestamp completate automat, resursa readusă la `DISPONIBILA`. |
| **F-11** | Metrici laborator (`/lab`) | **PASSED** | Contoarele `Disponibile / În utilizare / Mentenanță / Defecte` corespund datelor returnate de API (verificat UI + `test_role_flows.py`). |

### 2.2. Teste de securitate (`S-01` – `S-13`)

| ID | Titlu test | Status | Rezultat observat |
|---|---|---|---|
| **S-01** | Acces fără token | **PASSED** | `GET /api/reservations` fără header `Authorization` și fără cookie → `HTTP 401`. |
| **S-02** | Student aprobă cerere | **PASSED** | `student1` apelează `/approve` → `HTTP 403`. |
| **S-03** | Profesor face predare | **PASSED** | `prof1` apelează `/handover` → `HTTP 403`. |
| **S-04** | Responsabil din alt laborator | **PASSED** | `lab2` apelează `/handover` pe sala lui `lab1` → `HTTP 403`. |
| **S-05** | Câmpuri restricționate resursă | **PASSED** | `lab1` trimite `PATCH /api/resources/{id}` cu `nume` → `HTTP 403`, `code=resource_fields_restricted`. |
| **S-06** | Câmpuri restricționate sală | **PASSED** | `lab1` trimite `PATCH /api/rooms/{id}` cu `cod` → `HTTP 403`. |
| **S-07** | Student vede rezervarea altuia (IDOR) | **PASSED** | `student1` apelează `GET /api/reservations/18` (al `student2`) → `HTTP 403`. |
| **S-08** | SQL injection în login | **PASSED** | Email `' OR '1'='1` → `HTTP 422`, autentificare respinsă (`test_ts02` PASSED). |
| **S-09** | SQL injection în căutare | **PASSED** | `GET /api/resources?search=' OR 1=1--` → `HTTP 200`, `total=0`, fără erori SQL. |
| **S-10** | XSS stocat | **PASSED** | Scop cu `<script>alert(1)</script>` randat ca text escapat, fără execuție JS (`FP-01`, `FP-02` Playwright PASSED). |
| **S-11** | CSRF / sesiune cookie | **PASSED** | Cookie setat cu `SameSite=Lax`, `HttpOnly`, plus CORS strict limitat la originile permise (`test_tp02` PASSED). |
| **S-12** | Token expirat / modificat | **PASSED** | JWT cu semnătura alterată → `HTTP 401` (`test_tp07` + live PASSED). |
| **S-13** | Parole stocate (bcrypt) | **PASSED** | Parolele sunt salvate ca hash bcrypt, niciodată în clar și neexpuse în răspunsuri API (`test_ts07` PASSED). |

### 2.3. Teste de performanță (`P-01` – `P-03`)

| ID | Titlu test | Status | Rezultat observat |
|---|---|---|---|
| **P-01** | Listare resurse (50 cereri concurente) | **FAILED** | `50/50` cereri au răspuns `HTTP 200`, dar `median = 2078.9 ms`, `p95 = 2789.5 ms`, `max = 2905.7 ms` (peste pragul țintă `p95 < 500 ms` pe un singur worker Uvicorn). Vezi **`BUG-MVP-03`**. |
| **P-02** | Creare rezervări concurente (20 simultane) | **FAILED** | Din 20 de cereri simultane pe același interval/resursă, **3 au returnat `HTTP 201`** (suprapuse în DB!) și doar 17 au returnat `HTTP 409`. Lipsește blocarea la nivel de rând (`SELECT ... FOR UPDATE`). Vezi **`BUG-MVP-01`**. |
| **P-03** | Încărcare catalog/pagină laborator | **PASSED** *(cu observație)* | Încărcare sub 3s în utilizare normală; testul Playwright `TPerf-01` cu `slowMo: 800` și încărcare paralelă a înregistrat `4731 ms` (> `3500 ms`). |

### 2.4. Teste de utilizabilitate, compatibilitate și audit (`U-01`–`U-04`, `C-01`–`C-02`, `A-01`–`A-12`)

| ID | Titlu test | Status | Rezultat observat |
|---|---|---|---|
| **U-01** | Mesaje de eroare clare în română | **PASSED** | Erorile apar în română lângă acțiune și în toast-uri (`TU-04` PASSED). |
| **U-02** | Respingere fără motiv | **PASSED** | Formularul cere motiv obligatoriu, cererea rămâne în așteptare (`TR-04` PASSED). |
| **U-03** | Navigare adaptată rolului | **PASSED** | „Laboratorul meu” apare exclusiv pentru `RESPONSABIL_LABORATOR`. |
| **U-04** | Paginare tabele | **PASSED** | `PaginationFooter` funcționează corect (`TR-03` PASSED). |
| **C-01** | Compatibilitate cross-browser | **PASSED** | Testul `TC-01` a trecut pe **Google Chrome** și **Mozilla Firefox**. |
| **C-02** | Rezoluții 1280 / 1366 / 1440 / 1920 px | **PASSED** | `TC-02` PASSED pe 1920×1080 și 1366×768 fără suprapuneri sau scroll orizontal. |
| **A-01** | Rezervare cu început în trecut | **PASSED** | `HTTP 400` (`invalid_reservation_interval`). |
| **A-02** | Rezervare > 30 zile | **PASSED** | `HTTP 400` (`invalid_reservation_interval`). |
| **A-03** | Retur înainte de predare | **PASSED** | `HTTP 400` („Tranziția de stare de la 'APROBATA' la 'FINALIZATA' nu este permisă.”). |
| **A-04** | Login cu parolă greșită și scurtă | **PASSED** | `HTTP 401` (nu `422`). |
| **A-05** | CSP strict pe API, relaxat pe `/docs` | **PASSED** | `/api/*` primește `default-src 'none'`; `/docs` păstrează CSP necesar Swagger UI. |
| **A-06** | Responsabil străin modifică resursă | **PASSED** | `HTTP 403` (`test_lab_isolation_resources_journal_and_reservations`). |
| **A-07** | Responsabil străin accesează jurnal tehnic | **PASSED** | `HTTP 403` / izolare strictă pe sălile proprii. |
| **A-08** | Profesor/responsabil străin citește rezervare student | **PASSED** | `HTTP 403`. |
| **A-09** | Validare payload resursă (`javascript:` URL / nume gol) | **PASSED** | `HTTP 422` (`test_resource_payload_validation`). |
| **A-10** | Admin creează sală cu responsabil ales | **PASSED** | `HTTP 201` cu responsabil valid; `HTTP 400` dacă admin se alocă pe sine. |
| **A-11** | Expirarea sesiunii (401) redirecționează la `/login` | **PASSED** | Verificat prin Playwright `FP-04` PASSED. |
| **A-12** | Acces direct prin URL la rute nepermise (`/admin`, `/lab`) | **PASSED** | Verificat prin Playwright `FP-03` PASSED (redirect la `/dashboard`). |
| **CAL-01** | Vizibilitate sloturi ocupate de alți studenți în `/resources/:id` | **FAILED** | `useResourceDetail.ts` apelează `/api/reservations?resursa_id=id` (care izolează studentul la propriile rezervări) în loc de `/api/resources/{id}/availability`. Vezi **`BUG-MVP-02`**. |
| **TF-10** | E2E Playwright blocare conflict slot ocupat | **FAILED** | Eșuează la rularea după ora 18:00 (selectarea implicită trece pe ziua de mâine la 09:00, în timp ce mock-ul `slotConflictOnHour10` ocupă doar `now..now+4h`). Vezi **`BUG-MVP-04`**. |

---

## 3. Tichete de tip „Bug” de raportat în Jira (descoperite la testarea MVP)

Mai jos sunt fișele complete, gata de creat ca sarcini de tip **Bug** în Jira (conform cerinței 4.2 din Laboratorul 11):

### BUG-MVP-01 — [Major / Critică] Race condition la rezervări concurente pe același interval (`P-02`)
- **Tip Jira:** `Bug` | **Prioritate:** `High / Major` | **Componentă:** `Backend / Reservations`
- **Descriere:** La trimiterea simultană a 20 de cereri `POST /api/reservations` pentru aceeași resursă și același interval orar (testul `P-02`), aplicația a creat **3 rezervări suprapuse cu `HTTP 201`** și a respins doar 17 cu `HTTP 409`.
- **Cauză rădăcină:** Metoda `ReservationService.create` verifică `find_conflicts(...)` fără o blocare tranzacțională pe rândul resursei (`SELECT ... FOR UPDATE`), permițând cererilor paralele să citească simultan absența conflictelor înainte de `COMMIT`.
- **Pași de reproducere:** Trimiteți 20 de cereri concurente `POST /api/reservations` pe același `resursa_id` și același interval `[T, T+2h]`.
- **Rezultat așteptat:** Exact 1 cerere returnează `201 Created`, iar celelalte 19 returnează `409 Conflict`.
- **Remediere planificată (v1.0):** Adăugare `SELECT id FROM resurse WHERE id = :id FOR UPDATE` înaintea verificării conflictelor în `backend/app/services/reservation_services.py` *(implementat pe ramura v1.0 `feat/v1-backend-db-productie-profil-rapoarte`)*.

### BUG-MVP-02 — [Majoră] Calendarul resursei (`/resources/:id`) nu afișează sloturile rezervate de alți studenți
- **Tip Jira:** `Bug` | **Prioritate:** `High / Major` | **Componentă:** `Frontend / Resources`
- **Descriere:** Atunci când `student2` are o rezervare aprobată/în așteptare pe o resursă, iar `student1` deschide pagina `/resources/:id`, slotul respectiv apare ca **liber** în calendarul de disponibilitate. `student1` poate selecta slotul și primește eroare `409 Conflict` abia după trimiterea formularului.
- **Cauză rădăcină:** Hook-ul `useResourceDetail.ts` interoghează `GET /api/reservations?resursa_id={id}` (care returnează unui student doar propriile rezervări din motive de izolare) în loc de endpoint-ul dedicat `GET /api/resources/{id}/availability` (care există în backend și expune exclusiv statusul sloturilor fără date personale).
- **Pași de reproducere:**
  1. Autentificați-vă ca `student2@univ.ro` și rezervați resursa #1 pe un slot viitor.
  2. Autentificați-vă ca `student1@univ.ro` și accesați `/resources/1`.
  3. Observați că slotul rezervat de `student2` nu este marcat ca ocupat în calendar.
- **Remediere planificată (v1.0):** Interogare `resourcesApi.getAvailability(...)` în `useResourceDetail.ts` *(implementat pe ramura v1.0 `feat/v1-frontend-profil-rapoarte-calendar`)*.

### BUG-MVP-03 — [Medie] Timp de răspuns p95 peste 500 ms la 50 de cereri concurente pe `/api/resources` (`P-01`)
- **Tip Jira:** `Bug` | **Prioritate:** `Medium` | **Componentă:** `Backend / Performance`
- **Descriere:** La executarea testului de performanță `P-01` (50 cereri concurente `GET /api/resources?limit=50`) pe mediul local cu un singur worker Uvicorn, toate cererile au reușit (`50/50 HTTP 200`), dar latența a fost `median = 2078.9 ms` și `p95 = 2789.5 ms`, depășind pragul țintă de `500 ms`.
- **Recomandare remediere (v1.0):** Rulare Uvicorn multi-worker în producție (`--workers 4`), optimizare `joinedload` / `selectinload` și adăugare indexuri compuse pe `resurse(este_activ, sala_id, categorie_id)`.

### BUG-MVP-04 — [Minoră / Test] Testul E2E `TF-10` depinde de ora rulării (eșuează după ora 18:00)
- **Tip Jira:** `Bug` | **Prioritate:** `Low` | **Componentă:** `Frontend / Tests E2E`
- **Descriere:** Testul `TF-10` (`frontend/e2e/resource-detail-booking.spec.ts`) eșuează dacă este rulat după ora locală 18:00, deoarece `useResourceDetail` selectează implicit ziua de mâine la `09:00`, în timp ce `mockApi.ts` (`slotConflictOnHour10`) generează conflictul doar pe intervalul `now .. now+4h`.
- **Remediere planificată (v1.0):** Extindere interval mock conflict la 36h în `mockApi.ts` *(implementat pe ramura v1.0 `feat/v1-frontend-profil-rapoarte-calendar`, verificat: `TF-10` PASSED)*.
