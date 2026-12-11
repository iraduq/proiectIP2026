/**
 * UI-12 – Rezervare validă făcută de un student (RAVI-118).
 *
 * Ce verifică: un student autentificat deschide o resursă, completează scopul și
 * trimite rezervarea; aplicația îl duce la pagina „Rezervările mele”.
 *
 * Cum funcționează: testul NU folosește backend-ul real. Cu `cy.intercept`
 * înlocuim răspunsurile API cu date de test (mock), deci testul este rapid,
 * repetabil și nu modifică baza de date.
 */

// 1. Datele de test (mock) ------------------------------------------------

const student = {
  id_utilizator: 10,
  nume: "Andrei Popescu",
  email: "student1@student.usv.ro",
  rol: "STUDENT",
  numar_matricol: "CS100001",
  facultate_id: 1,
  permissions: ["resources:read", "bookings:read", "bookings:create", "structure:read"],
};

const resursa = {
  id: 1,
  nume: "Stație GPU NVIDIA RTX 4090 Deep Learning",
  cod_inventar: "HPC-RTX-4090-01",
  categorie_id: 1,
  categorie_nume: "Calculatoare și HPC",
  sala_id: 1,
  sala_cod: "C301",
  sala_nume: "Laborator Inteligență Artificială și HPC",
  departament_id: 1,
  departament_nume: "Calculatoare și Automatizări",
  facultate_id: 1,
  facultate_nume: "Facultatea de Inginerie Electrică și Știința Calculatoarelor",
  descriere: "Stație de lucru pentru antrenare rețele neuronale",
  specificatii: "GPU NVIDIA RTX 4090 24GB",
  stare_tehnica: "DISPONIBILA",
  is_active: true,
};

// Calendarul: 5 zile cu sloturile 8–17, toate libere.
function disponibilitate() {
  const zile = Array.from({ length: 5 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      data: d.toISOString().split("T")[0],
      slots: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((ora) => ({
        ora,
        interval: `${String(ora).padStart(2, "0")}:00 - ${String(ora + 1).padStart(2, "0")}:00`,
        status: "LIBER",
      })),
    };
  });
  return { resursa_id: 1, zile };
}

const pagina = (items: unknown[]) => ({ items, total: items.length, skip: 0, limit: 100 });

// 2. Testul ---------------------------------------------------------------

describe("UI-12: rezervare validă student", () => {
  beforeEach(() => {
    // Orice alt apel GET către API primește o listă goală (Cypress folosește
    // ultima regulă potrivită, deci regulile specifice de mai jos au prioritate).
    cy.intercept("GET", "/api/**", pagina([]));
    // Aplicația crede că studentul este deja autentificat.
    cy.intercept("GET", "/api/auth/me", student).as("me");
    // Detaliile resursei și calendarul ei.
    cy.intercept("GET", "/api/resources/1", resursa);
    cy.intercept("GET", "/api/resources/1/availability", disponibilitate());
    // Cota: studentul are 1 rezervare activă din maximum 4, deci poate rezerva.
    cy.intercept("GET", "/api/reservations/quota", {
      active_count: 1,
      max_limit: 4,
      max_active: 4,
      can_reserve: true,
      remaining: 3,
      active_reservations: [],
    });
    // Lista de rezervări vine goală.
    cy.intercept({ method: "GET", pathname: "/api/reservations" }, pagina([]));
  });

  it("studentul trimite o rezervare validă și ajunge la lista de rezervări", () => {
    // Răspunsul serverului la crearea rezervării: stare IN_ASTEPTARE.
    cy.intercept("POST", "/api/reservations", (req) => {
      req.reply({
        statusCode: 201,
        body: {
          id: 999,
          resursa_id: 1,
          resursa_nume: resursa.nume,
          resursa_cod: resursa.cod_inventar,
          utilizator_id: student.id_utilizator,
          utilizator_nume: student.nume,
          utilizator_email: student.email,
          sala_cod: resursa.sala_cod,
          data_inceput: req.body.data_inceput,
          data_sfarsit: req.body.data_sfarsit,
          scop: req.body.scop,
          stare: "IN_ASTEPTARE",
          created_at: new Date().toISOString(),
        },
      });
    }).as("creeazaRezervare");

    // Pas 1: deschidem pagina resursei.
    cy.visit("/resources/1");
    cy.contains("Interval selectat").should("be.visible");

    // Pas 2: completăm scopul rezervării.
    cy.get("textarea[placeholder*='proiect licență']").type(
      "Antrenare rețea neuronală pentru lucrarea de licență",
    );

    // Pas 3: trimitem formularul.
    cy.contains("button", "Continuă cu rezervarea").click();

    // Pas 4: aplicația a trimis cererea corectă către server...
    cy.wait("@creeazaRezervare").then(({ request }) => {
      expect(request.body.resursa_id).to.eq(1);
      expect(request.body.scop).to.eq("Antrenare rețea neuronală pentru lucrarea de licență");
    });

    // ...și ne-a dus la pagina rezervărilor.
    cy.location("pathname").should("eq", "/reservations");
  });
});
