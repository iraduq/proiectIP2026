# Manual de utilizare și ghid de instalare — Research Resource Manager (RRM)

**Versiune document:** 1.0  
**Aplicație:** Research Resource Manager (Sistem centralizat de gestiune și rezervare a resurselor de cercetare universitare)  
**Echipa:** Echipa 3 (RAVI) — Ingineria Programelor  
**Data:** 08.12.2026  

---

## Cuprins

1. [Prezentare generală](#1-prezentare-generală)
2. [Resurse hardware și software necesare la beneficiar](#2-resurse-hardware-și-software-necesare-la-beneficiar)
3. [Condiții și tutorial pas cu pas de instalare](#3-condiții-și-tutorial-pas-cu-pas-de-instalare)
4. [Pregătirea bazei de date pentru producție (eliminarea datelor de test)](#4-pregătirea-bazei-de-date-pentru-producție-eliminarea-datelor-de-test)
5. [Ghid de utilizare pe roluri și secțiuni](#5-ghid-de-utilizare-pe-roluri-și-secțiuni)
   - [5.1. Acces general, autentificare și profil](#51-acces-general-autentificare-și-profil)
   - [5.2. Secțiunea Student](#52-secțiunea-student)
   - [5.3. Secțiunea Profesor](#53-secțiunea-profesor)
   - [5.4. Secțiunea Responsabil de laborator](#54-secțiunea-responsabil-de-laborator)
   - [5.5. Secțiunea Administrator](#55-secțiunea-administrator)
6. [Mentenanță, backup și depanare](#6-mentenanță-backup-și-depanare)

---

## 1. Prezentare generală

**Research Resource Manager (RRM)** este o aplicație web destinată instituțiilor de învățământ superior și centrelor de cercetare pentru evidența centralizată, monitorizarea stării tehnice și rezervarea echipamentelor și spațiilor de laborator.

Platforma utilizează o arhitectură client–server separată:
- **Backend REST API:** Python 3.12+ / FastAPI, SQLAlchemy (async), migrări Alembic, autentificare JWT + cookie securizat `HttpOnly`, control al accesului pe roluri (**RBAC**) stocat relațional în PostgreSQL.
- **Frontend Web UI:** React 19, TypeScript, Vite, Tailwind CSS.
- **Bază de date relațională:** PostgreSQL 16+.

Aplicația deservește 4 roluri distincte: **Student**, **Profesor**, **Responsabil de laborator** și **Administrator**.

---

## 2. Resurse hardware și software necesare la beneficiar

Această secțiune este destinată **inginerului de sistem** al beneficiarului pentru dimensionarea infrastructurii înainte de instalare.

### 2.1. Cerințe hardware

| Componentă | Minim (până la 100 utilizatori simultan) | Recomandat (instituție completă, 300+ utilizatori) |
|---|---|---|
| **Procesor (CPU)** | 2 vCPU (x86_64, min. 2.0 GHz) | 4–8 vCPU (x86_64) |
| **Memorie RAM** | 4 GB RAM | 8–16 GB RAM |
| **Spațiu pe disc (SSD)** | 20 GB liberi | 50 GB SSD/NVMe (include backup-uri DB și loguri) |
| **Rețea** | 100 Mbps, acces LAN/Internet | 1 Gbps, certificat TLS/HTTPS valid |
| **Stație client (utilizator)** | Orice PC/laptop cu rezoluție min. 1280×720 | 1440×900 sau 1920×1080 |

### 2.2. Cerințe software

| Software | Versiune minimă | Rol |
|---|---|---|
| **Sistem de operare server** | Ubuntu Server 22.04+ / Windows Server 2022 / Windows 10-11 (64-bit) | Găzduire backend, frontend și DB |
| **PostgreSQL** | 16.0+ | Server bază de date relațională |
| **Python** | 3.12+ (testat inclusiv pe 3.14) | Rulare server API FastAPI & Alembic |
| **Node.js & npm** | Node.js 20 LTS+, npm 10+ | Compilare bundle producție frontend (`dist/`) |
| **Reverse Proxy (producție)** | Nginx 1.24+ / Caddy 2+ / IIS cu ARR | Terminare HTTPS (TLS), servire fișiere statice `frontend/dist/` și proxy `/api` → `:8000` |
| **Browser client** | Google Chrome 120+, Mozilla Firefox 120+, Microsoft Edge 120+, Safari 17+ | Accesare interfață web |

### 2.3. Porturi de rețea

| Serviciu | Port implicit | Vizibilitate recomandată |
|---|---|---|
| Reverse Proxy HTTPS (Frontend + `/api`) | `443` (HTTPS) / `80` (redirect la 443) | Public / Rețea universitară |
| Backend API (Uvicorn/Gunicorn) | `8000` | Doar intern (`127.0.0.1`), accesat prin Reverse Proxy |
| PostgreSQL Server | `5432` (sau port dedicat ex. `2023`) | Doar intern (`127.0.0.1` / rețea privată DB) |

---

## 3. Condiții și tutorial pas cu pas de instalare

### 3.1. Condiții prealabile

Înainte de instalare, asigurați-vă că:
1. Serviciul **PostgreSQL** este instalat și pornit (`Running`).
2. Aveți instalate `python` (cu `venv` și `pip`), `node`, `npm` și `git`.
3. Aveți pregătită o cheie secretă criptografică aleatoare pentru `SECRET_KEY` (minim 32 de caractere; în producție aplicația **refuză pornirea** cu cheia implicită de dezvoltare).

### 3.2. Pasul 1 — Crearea bazei de date PostgreSQL

Conectați-vă la PostgreSQL (via `psql` sau **pgAdmin 4**) și creați un utilizator dedicat și baza de date:

```sql
CREATE USER rrm_app WITH PASSWORD 'PAROLA_PUTERNICA_DB';
CREATE DATABASE research_resource_manager OWNER rrm_app ENCODING 'UTF8';
GRANT ALL PRIVILEGES ON DATABASE research_resource_manager TO rrm_app;
```

### 3.3. Pasul 2 — Descărcarea codului sursă

```powershell
git clone https://github.com/iraduq/proiectIP2026.git
cd proiectIP2026
```

### 3.4. Pasul 3 — Configurarea și instalarea Backend-ului

1. Navigați în directorul `backend`, creați mediul virtual și instalați dependințele:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
   *(Pe Linux: `source .venv/bin/activate`.)*

2. Generați o cheie `SECRET_KEY` sigură (64 caractere hex):
   ```powershell
   python -c "import secrets; print(secrets.token_hex(32))"
   ```

3. Creați fișierul `backend/.env` pornind de la `backend/.env.example`, configurat pentru **producție**:
   ```env
   DATABASE_URL=postgresql+asyncpg://rrm_app:PAROLA_PUTERNICA_DB@127.0.0.1:5432/research_resource_manager
   SECRET_KEY=<CHEIA_GENERATA_MIN_32_CARACTERE>
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=60
   ENVIRONMENT=production
   SEED_DEMO_DATA=false
   INITIAL_ADMIN_EMAIL=admin@institutie.ro
   INITIAL_ADMIN_PASSWORD=ParolaAdminPuternica2026!
   INITIAL_ADMIN_NAME=Administrator Sistem
   CORS_ORIGINS=["https://resurse.institutie.ro"]
   ```

4. Aplicați toate migrările bazei de date cu **Alembic**:
   ```powershell
   alembic upgrade head
   ```

### 3.5. Pasul 4 — Compilarea Frontend-ului pentru producție

1. Navigați în directorul `frontend` și instalați pachetele:
   ```powershell
   cd ..\frontend
   npm ci
   npm run build
   ```
2. Fișierele statice optimizate sunt generate în `frontend/dist/`.
3. Configurați Reverse Proxy-ul (ex. Nginx) pentru a servi `frontend/dist/` cu fallback SPA (`try_files $uri /index.html;`) și a redirecționa toate cererile `/api/*` către `http://127.0.0.1:8000`.

### 3.6. Pasul 5 — Pornirea serverului Backend și verificarea instalării

Din directorul `backend` (cu mediul virtual activat):
```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4
```

Verificați starea serverului accesând endpoint-ul de sănătate:
```powershell
curl http://127.0.0.1:8000/health
```
Răspuns așteptat: `HTTP 200 OK` cu starea serviciului.

---

## 4. Pregătirea bazei de date pentru producție (eliminarea datelor de test)

Conform cerințelor de livrare la beneficiar, baza de date de producție trebuie să conțină **exclusiv datele esențiale funcționării aplicației** (tabelele RBAC `roluri`, `permisiuni`, `permisiuni_rol` și contul inițial de administrator), **fără date de test/demo** (fără conturi `student1@univ.ro`, instituții fictive, resurse sau rezervări demonstrative).

### 4.1. Instalare curată (bază de date nouă)

Cu `ENVIRONMENT=production` și `SEED_DEMO_DATA=false` în `backend/.env`, rulați:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
python -m app.db.seed --production --admin-email admin@institutie.ro --admin-password "ParolaAdminPuternica2026!" --admin-name "Administrator Sistem"
```

Această comandă:
- populează cele 4 roluri (`ADMINISTRATOR`, `PROFESOR`, `RESPONSABIL_LABORATOR`, `STUDENT`) și toate permisiunile RBAC;
- creează **un singur cont de administrator** (dacă nu există deja unul);
- **nu** introduce niciun cont demo, nicio instituție, facultate, sală, resursă, rezervare sau intrare de jurnal tehnic de test.

### 4.2. Curățarea unei baze de date care a conținut date de test

Dacă aplicația a fost testată anterior pe aceeași bază de date, eliminați complet toate înregistrările de test rulând:

```powershell
python -m app.db.seed --purge-demo --admin-email admin@institutie.ro --admin-password "ParolaAdminPuternica2026!" --admin-name "Administrator Sistem"
```

### 4.3. Verificare finală SQL înainte de predare

Rulați interogarea de mai jos în PostgreSQL pentru confirmare:

```sql
SELECT 'roluri' AS tabela, COUNT(*) FROM roluri
UNION ALL SELECT 'permisiuni', COUNT(*) FROM permisiuni
UNION ALL SELECT 'utilizatori', COUNT(*) FROM utilizatori
UNION ALL SELECT 'institutii', COUNT(*) FROM institutii
UNION ALL SELECT 'resurse', COUNT(*) FROM resurse
UNION ALL SELECT 'rezervari', COUNT(*) FROM rezervari
UNION ALL SELECT 'jurnal_tehnic', COUNT(*) FROM jurnal_tehnic;
```

Rezultat așteptat în producție:
- `roluri` = `4`, `permisiuni` > `0`, `utilizatori` = `1` (doar administratorul real);
- `institutii`, `resurse`, `rezervari`, `jurnal_tehnic` = `0`.

> **Recomandare de securitate:** După prima autentificare în aplicație, administratorul trebuie să își schimbe parola din pagina `/profile` și să șteargă valoarea `INITIAL_ADMIN_PASSWORD` din fișierul `.env`.

---

## 5. Ghid de utilizare pe roluri și secțiuni

### 5.1. Acces general, autentificare și profil

1. **Pagina de bun venit (`/` sau `/welcome`):** Prezintă platforma și oferă acces direct către autentificare și înregistrare.
2. **Autentificare (`/login`):** Introduceți adresa de email instituțională și parola. Sesiunea este securizată prin cookie `HttpOnly` (`access_token`). După autentificare sunteți redirecționat automat în `/dashboard`.
3. **Înregistrare cont student (`/register`):** Disponibilă public exclusiv pentru rolul **Student**. Completați prenumele, numele, email-ul, parola (min. 8 caractere, literă mare, literă mică, cifră și caracter special), numărul matricol și selectați facultatea. *(Conturile de personal — Profesor, Responsabil de laborator, Administrator — sunt gestionate administrativ.)*
4. **Căutare globală live (`GlobalSearch`):** Disponibilă în bara laterală/superioară pentru toți utilizatorii autentificați — caută simultan echipamente, săli, departamente și facultăți.
5. **Profil și securitate (`/profile`):** Orice utilizator autentificat își poate vizualiza rolul, facultatea/identificatorul, își poate actualiza numele și își poate schimba parola (cu validarea parolei curente).
6. **Deconectare:** Folosiți butonul de deconectare din bara de navigare pentru închiderea sesiunii și ștergerea cookie-ului de autentificare.

---

### 5.2. Secțiunea Student

Studenții au acces izolat automat la sălile și echipamentele propriei facultăți și pot deține maximum **4 rezervări active simultan**.

| Pagină / Secțiune | Rută | Acțiuni disponibile pentru Student |
|---|---|---|
| **Panou de bord** | `/dashboard` | Vizualizează cota personală de rezervări (`X / 4`), numărul matricol, facultatea, rezervările active și scurtături către catalog. |
| **Catalog resurse** | `/resources` | Caută și filtrează echipamentele facultății după nume, categorie, sală și stare tehnică (`Disponibilă`, `În mentenanță`, `Defectă`). |
| **Detaliu resursă & Rezervare** | `/resources/:id` | Consultă specificațiile echipamentului și calendarul de disponibilitate pe ore/zile (sloturile ocupate sunt blocate vizual). Alege intervalul (pe ore sau pe zile, max. 30 zile, nu în trecut), completează scopul și trimite cererea de rezervare (stare inițială: `În așteptare`). |
| **Rezervările mele** | `/reservations` | Urmărește statusul cererilor proprii (`În așteptare`, `Aprobată`, `Respinsă` cu motiv, `Finalizată`, `Anulată`) și poate anula cererile aflate în așteptare. |
| **Laboratoare și săli** | `/rooms` | Consultă sălile și laboratoarele active ale facultății proprii (capacitate, etaj, responsabil). |
| **Rapoarte** | `/reports` | Vizualizează statistica rezervărilor proprii și poate exporta lista propriilor rezervări în format CSV. |

**Reguli validate automat pentru studenți:**
- Maximum **4 rezervări active** simultan (la depășire apare fereastra de avertizare privind plafonul).
- Nu se pot rezerva intervale suprapuse pe aceeași resursă, intervale din trecut sau perioade mai lungi de 30 de zile.
- Nu se pot rezerva echipamente aflate în stare `În mentenanță` sau `Defectă`.

---

### 5.3. Secțiunea Profesor

Cadrele didactice pot rezerva echipamente atât individual, cât și pentru activități didactice de grupă.

| Pagină / Secțiune | Rută | Acțiuni disponibile pentru Profesor |
|---|---|---|
| **Panou de bord** | `/dashboard` | Indicatori generali despre săli, facultăți, departamente și rezervări proprii. |
| **Panou departament** | `/professor` | Vizualizează activitățile departamentului și accesează rapid fluxul de rezervare didactică. |
| **Rezervare de grupă** | `/professor/group-booking` | Rezervă echipamente pentru ore de laborator/proiecte didactice cu specificarea grupei și scopului. |
| **Catalog resurse** | `/resources` | Consultă și filtrează echipamentele disponibile, inițiază rezervări din `/resources/:id`. |
| **Rezervările mele** | `/reservations` | Gestionează rezervările proprii (vizualizare status, anulare). |
| **Laboratoare și săli** | `/rooms` | Consultă catalogul de laboratoare și săli cu filtrare în cascadă (Instituție → Facultate → Departament). |
| **Rapoarte** | `/reports` | Statistici personale și export CSV al rezervărilor proprii. |

---

### 5.4. Secțiunea Responsabil de laborator

Responsabilul de laborator gestionează exclusiv sălile, echipamentele, cererile de rezervare și intervențiile tehnice din laboratoarele aflate în responsabilitatea sa (izolarea între laboratoare este aplicată strict la nivel de API).

| Pagină / Secțiune | Rută | Acțiuni disponibile pentru Responsabil |
|---|---|---|
| **Laboratorul meu** | `/lab` | Panoul operațional principal: afișează contoarele în timp real ale resurselor din sălile proprii (`Disponibile`, `În utilizare`, `Mentenanță`, `Defecte`), lista de cereri de aprobat/respins, predări/returi și adăugare rapidă în jurnalul tehnic. |
| **Gestiune laborator** | `/professor` | Vizualizare agregată și procesare cereri pentru sălile gestionate. |
| **Rezervări și cereri** | `/reservations` | Fluxul complet al ciclului de viață al unei cereri:<br>1. **Aprobare** (`IN_ASTEPTARE` → `APROBATA`) sau **Respingere motivată** (`IN_ASTEPTARE` → `RESPINSA`, motivul este obligatoriu).<br>2. **Predare echipament (Handover):** înregistrează data predării și starea inițială (`FUNCTIONAL` / `VERIFICARE`).<br>3. **Retur fizic (Return):** finalizează rezervarea (`FINALIZATA`) și consemnează starea la retur (`Disponibilă`, `În mentenanță` sau `Defectă`); dacă echipamentul este returnat defect/în mentenanță, starea resursei se actualizează automat și se creează o înregistrare în jurnalul tehnic. |
| **Jurnal tehnic** | `/technical-history` | Consultă istoricul intervențiilor pentru echipamentele proprii și adaugă fișe noi (`Mentenanță preventivă`, `Raport defecțiune`, `Reparație`, `Calibrare`, `Inspecție tehnică`). Actualizarea stării tehnice se reflectă imediat în catalog (iar raportarea unei defecțiuni respinge automat cererile în așteptare). |
| **Catalog resurse** | `/resources` | Poate actualiza câmpurile permise (ex. stare tehnică/descriere) pentru resursele din sălile proprii; modificarea câmpurilor structurale (`nume`, `cod_inventar`, `sala_id`) este rezervată administratorului. |
| **Laboratoare și săli** | `/rooms` | Poate edita doar `descriere` și `capacitate` pe sălile proprii; restul câmpurilor sunt protejate. |
| **Rapoarte** | `/reports` | Vizualizează statisticile laboratoarelor proprii și exportă CSV cu rezervările din sălile gestionate. |

---

### 5.5. Secțiunea Administrator

Administratorul deține controlul complet asupra structurii academice, inventarului de echipamente, permisiunilor și raportării globale.

| Pagină / Secțiune | Rută | Acțiuni disponibile pentru Administrator |
|---|---|---|
| **Structură academică** | `/admin/academic` | Administrare completă pe 3 file:<br>• **Instituții:** creare, editare, activare/dezactivare, ștergere.<br>• **Facultăți:** asociere cu instituția, editare, activare/dezactivare, ștergere.<br>• **Departamente:** asociere cu facultatea, desemnare șef departament (`PROFESOR`, max. 2 departamente/profesor), activare/dezactivare, ștergere. |
| **Laboratoare și săli** | `/rooms` | Creare sală nouă (cu selecție obligatorie a unui responsabil cu rol `RESPONSABIL_LABORATOR` sau `PROFESOR`), editare completă, reasignare responsabil, activare/dezactivare și ștergere. |
| **Administrare & Inventar** | `/admin` | Gestiune categorii de resurse, adăugare/editare/dezactivare echipamente în inventar, transfer echipamente între laboratoare și vizualizare matrice RBAC (roluri și permisiuni). |
| **Catalog resurse** | `/resources` | Vizibilitate globală asupra tuturor resurselor (active și inactive) și operațiuni CRUD. |
| **Jurnal tehnic** | `/technical-history` | Audit complet al tuturor intervențiilor tehnice din instituție și adăugare fișe tehnice. |
| **Rapoarte globale & Export** | `/reports` | Statistici agregate pe întreaga instituție (total rezervări, rată de aprobare, top resurse utilizate, distribuție stare tehnică) și export CSV filtrat după stare. |

**Ordinea recomandată de configurare inițială de către Administrator (după instalarea pe baza de date curată):**
1. Autentificare cu contul inițial de administrator și schimbarea parolei din `/profile`.
2. Crearea ierarhiei academice în `/admin/academic`: **Instituție → Facultăți → Departamente**.
3. Crearea conturilor personalului (profesori și responsabili de laborator) și crearea sălilor în `/rooms` cu alocarea responsabililor.
4. Definirea categoriilor de echipamente și adăugarea resurselor în `/admin` / `/resources`.

---

## 6. Mentenanță, backup și depanare

### 6.1. Backup periodic al bazei de date

Se recomandă programarea unui backup zilnic automat cu `pg_dump`:

```powershell
pg_dump -U rrm_app -h 127.0.0.1 -p 5432 -F c -f backup_rrm_$(Get-Date -Format yyyyMMdd).dump research_resource_manager
```

Restaurare din backup:
```powershell
pg_restore -U rrm_app -h 127.0.0.1 -p 5432 -d research_resource_manager --clean backup_rrm_YYYYMMDD.dump
```

### 6.2. Probleme uzuale și rezolvare

| Simptom | Cauză probabilă | Soluție |
|---|---|---|
| Backend-ul nu pornește în `ENVIRONMENT=production` | `SECRET_KEY` este implicit sau sub 32 de caractere | Generați o cheie nouă de 64 caractere și actualizați `backend/.env`. |
| Eroare SQL `column ... does not exist` | Migrările Alembic nu au fost aplicate după actualizare | Rulați `alembic upgrade head` în directorul `backend`. |
| Frontend-ul primește erori CORS | Originea domeniului lipsește din `CORS_ORIGINS` | Adăugați URL-ul exact (ex. `https://resurse.institutie.ro`) în `CORS_ORIGINS` din `backend/.env` și reporniți backend-ul. |
| Utilizatorii nu se pot autentifica prin cookie în producție | Aplicația este accesată pe HTTP simplu în loc de HTTPS | Cookie-ul `access_token` are atributul `Secure` în modul `production`; serviți aplicația exclusiv prin HTTPS. |
