import type { Page } from "@playwright/test"

export type MockRole = "STUDENT" | "PROFESOR" | "RESPONSABIL_LABORATOR" | "ADMINISTRATOR"

export interface MockApiOptions {
  initialUser?: {
    id_utilizator: number
    nume: string
    email: string
    rol: MockRole
    permissions: string[]
    facultate_id?: number
    numar_matricol?: string
  } | null
  activeQuotaCount?: number
  maxQuotaLimit?: number
  slotConflictOnHour10?: boolean
}

const ROLE_USERS: Record<MockRole, NonNullable<MockApiOptions["initialUser"]>> = {
  STUDENT: {
    id_utilizator: 10,
    nume: "Andrei Popescu",
    email: "student1@univ.ro",
    rol: "STUDENT",
    numar_matricol: "CS100001",
    facultate_id: 1,
    permissions: ["resources:read", "bookings:read", "bookings:create", "structure:read"],
  },
  PROFESOR: {
    id_utilizator: 20,
    nume: "Dan Georgescu",
    email: "prof1@univ.ro",
    rol: "PROFESOR",
    facultate_id: 1,
    permissions: ["resources:read", "bookings:read", "bookings:create", "structure:read"],
  },
  RESPONSABIL_LABORATOR: {
    id_utilizator: 30,
    nume: "Sorin Enache",
    email: "lab1@univ.ro",
    rol: "RESPONSABIL_LABORATOR",
    facultate_id: 1,
    permissions: [
      "resources:read",
      "resources:update",
      "bookings:read",
      "bookings:create",
      "bookings:approve",
      "technical_history:read",
      "technical_history:create",
      "structure:read",
    ],
  },
  ADMINISTRATOR: {
    id_utilizator: 1,
    nume: "Alexandru Vasile",
    email: "admin1@univ.ro",
    rol: "ADMINISTRATOR",
    facultate_id: 1,
    permissions: [
      "users:manage",
      "structure:read",
      "structure:manage",
      "resources:read",
      "resources:create",
      "resources:update",
      "resources:delete",
      "bookings:read",
      "bookings:create",
      "bookings:approve",
      "technical_history:read",
      "technical_history:create",
    ],
  },
}

export async function setupMockApi(page: Page, options: MockApiOptions = {}) {
  let currentUser = options.initialUser !== undefined ? options.initialUser : null
  const activeCount = options.activeQuotaCount ?? 1
  const maxLimit = options.maxQuotaLimit ?? 4

  const mockResources = [
    {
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
      descriere: "Stație de lucru pentru antrenare rețele neuronale și simulări CUDA",
      specificatii: "GPU NVIDIA RTX 4090 24GB VRAM, CPU AMD Threadripper 64GB DDR5",
      stare_tehnica: "DISPONIBILA",
      is_active: true,
    },
    {
      id: 2,
      nume: "Osciloscop Digital Keysight InfiniiVision 1GHz",
      cod_inventar: "MS-KEYSIGHT-1GHZ",
      categorie_id: 2,
      categorie_nume: "Instrumente și măsură",
      sala_id: 2,
      sala_cod: "C204",
      sala_nume: "Laborator Electronică și Comunicații",
      departament_id: 1,
      departament_nume: "Calculatoare și Automatizări",
      facultate_id: 1,
      facultate_nume: "Facultatea de Inginerie Electrică și Știința Calculatoarelor",
      descriere: "Osciloscop cu 4 canale analogice și16 canale digitale MSO",
      specificatii: "1 GHz lățime de bandă, 5 GSa/s, analiză protocol I2C/SPI/UART",
      stare_tehnica: "DISPONIBILA",
      is_active: true,
    },
  ]

  const mockRooms = [
    {
      id: 1,
      cod: "C301",
      nume: "Laborator Inteligență Artificială și HPC",
      tip_sala: "LABORATOR_CERCETARE",
      departament_id: 1,
      departament_nume: "Calculatoare și Automatizări",
      facultate_id: 1,
      facultate_nume: "FIESC",
      etaj: 3,
      capacitate: 24,
      responsabil_id: 30,
      responsabil_nume: "Sorin Enache",
      is_active: true,
    },
  ]

  let mockReservations = [
    {
      id: 101,
      resursa_id: 1,
      resursa_nume: "Stație GPU NVIDIA RTX 4090 Deep Learning",
      resursa_cod: "HPC-RTX-4090-01",
      utilizator_id: 10,
      utilizator_nume: "Andrei Popescu",
      utilizator_email: "student1@univ.ro",
      sala_cod: "C301",
      data_inceput: options.slotConflictOnHour10
        ? new Date().toISOString()
        : new Date(Date.now() + 2 * 86400_000).toISOString(),
      data_sfarsit: options.slotConflictOnHour10
        ? new Date(Date.now() + 36 * 3600_000).toISOString()
        : new Date(Date.now() + 2 * 86400_000 + 7200_000).toISOString(),
      scop: "Antrenare model viziune artificială licență",
      stare: "APROBATA",
      created_at: new Date().toISOString(),
    },
    {
      id: 102,
      resursa_id: 2,
      resursa_nume: "Osciloscop Digital Keysight InfiniiVision 1GHz",
      resursa_cod: "MS-KEYSIGHT-1GHZ",
      utilizator_id: 10,
      utilizator_nume: "Andrei Popescu",
      utilizator_email: "student1@univ.ro",
      sala_cod: "C204",
      data_inceput: new Date(Date.now() + 86400_000).toISOString(),
      data_sfarsit: new Date(Date.now() + 93600_000).toISOString(),
      scop: "Măsurători semnal PWM laborator",
      stare: "IN_ASTEPTARE",
      created_at: new Date().toISOString(),
    },
  ]

  let mockTechnicalHistory = [
    {
      id: 501,
      resursa_id: 1,
      resursa_nume: "Stație GPU NVIDIA RTX 4090 Deep Learning",
      resursa_cod: "HPC-RTX-4090-01",
      utilizator_id: 30,
      utilizator_nume: "Sorin Enache",
      tip_interventie: "MENTENANTA_PREVENTIVA",
      descriere: "Curățare sistem răcire și actualizare driver CUDA 12.4.",
      stare_anterioara: "DISPONIBILA",
      stare_noua: "DISPONIBILA",
      created_at: new Date().toISOString(),
    },
  ]

  let mockInstitutions: Record<string, unknown>[] = []

  await page.route((url) => url.pathname.startsWith("/api/"), async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    const method = req.method()

    if (path === "/api/auth/me" && method === "GET") {
      if (!currentUser) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Neautentificat", code: "invalid_token" }),
        })
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(currentUser),
      })
    }

    if (path === "/api/auth/login" && method === "POST") {
      const body = req.postDataJSON() || {}
      if (body.password !== "Password123!") {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({
            detail: "Credențiale incorecte. Verifică email-ul și parola.",
            code: "invalid_credentials",
          }),
        })
      }
      if (body.email?.includes("admin")) currentUser = ROLE_USERS.ADMINISTRATOR
      else if (body.email?.includes("lab")) currentUser = ROLE_USERS.RESPONSABIL_LABORATOR
      else if (body.email?.includes("prof")) currentUser = ROLE_USERS.PROFESOR
      else currentUser = ROLE_USERS.STUDENT

      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ access_token: "mock-jwt-token", token_type: "bearer" }),
      })
    }

    if (path === "/api/auth/register" && method === "POST") {
      const body = req.postDataJSON() || {}
      currentUser = {
        ...ROLE_USERS.STUDENT,
        nume: `${body.first_name || "Ion"} ${body.last_name || "Popescu"}`,
        email: body.email || "nou@univ.ro",
      }
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(currentUser),
      })
    }

    if (path === "/api/auth/logout" && method === "POST") {
      currentUser = null
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
    }

    if (path === "/api/auth/faculties" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { id: 1, nume: "FIESC", cod: "FIESC", institutie_nume: "USV" },
        ]),
      })
    }

    if (path.match(/^\/api\/resources\/\d+\/availability$/) && method === "GET") {
      const today = new Date()
      const zile = Array.from({ length: 5 }, (_, idx) => {
        const d = new Date(today)
        d.setDate(today.getDate() + idx)
        const iso = d.toISOString().split("T")[0]
        return {
          data: iso,
          slots: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((ora) => ({
            ora,
            interval: `${String(ora).padStart(2, "0")}:00 - ${String(ora + 1).padStart(2, "0")}:00`,
            status: options.slotConflictOnHour10 && idx === 0 && ora === 10 ? "OCUPAT" : "LIBER",
          })),
        }
      })
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ resursa_id: 1, zile }),
      })
    }

    if (path.match(/^\/api\/resources\/\d+$/) && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockResources[0]),
      })
    }

    if (path === "/api/resources" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: mockResources,
          total: mockResources.length,
          skip: 0,
          limit: 50,
        }),
      })
    }

    const json = (status: number, body: unknown) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) })
    const page_ = (items: unknown[]) => ({ items, total: items.length, skip: 0, limit: 100 })

    if (path === "/api/institutions" && method === "GET") {
      return json(200, page_(mockInstitutions))
    }
    if (path === "/api/institutions" && method === "POST") {
      const created = { id: 1, is_active: true, ...req.postDataJSON() }
      mockInstitutions = [created]
      return json(201, created)
    }
    if (path.match(/^\/api\/institutions\/\d+$/) && method === "PATCH") {
      mockInstitutions = [{ ...mockInstitutions[0], ...req.postDataJSON() }]
      return json(200, mockInstitutions[0])
    }
    if (path.match(/^\/api\/institutions\/\d+$/) && method === "DELETE") {
      mockInstitutions = []
      return route.fulfill({ status: 204, body: "" })
    }

    if (path === "/api/rooms/my" && method === "GET") {
      return json(200, page_(mockRooms))
    }
    if (path.match(/^\/api\/rooms\/\d+$/) && method === "PATCH") {
      Object.assign(mockRooms[0], req.postDataJSON())
      return json(200, mockRooms[0])
    }

    if (path.match(/^\/api\/resources\/\d+$/) && method === "PATCH") {
      const target = mockResources.find((r) => r.id === Number(path.split("/")[3]))!
      Object.assign(target, req.postDataJSON())
      return json(200, target)
    }

    if (path === "/api/rooms" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: mockRooms,
          total: mockRooms.length,
          skip: 0,
          limit: 50,
        }),
      })
    }

    if (path === "/api/reservations/quota" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          active_count: activeCount,
          max_limit: maxLimit,
          max_active: maxLimit,
          can_reserve: activeCount < maxLimit,
          remaining: Math.max(0, maxLimit - activeCount),
          active_reservations: mockReservations,
        }),
      })
    }

    if (path === "/api/reservations" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...page_(
            mockReservations.filter(
              (r) => !url.searchParams.get("stare") || r.stare === url.searchParams.get("stare")
            )
          ),
        }),
      })
    }

    if (path === "/api/reservations" && method === "POST") {
      const body = req.postDataJSON() || {}
      const created = {
        id: 999,
        resursa_id: body.resursa_id || 1,
        resursa_nume: "Stație GPU NVIDIA RTX 4090 Deep Learning",
        resursa_cod: "HPC-RTX-4090-01",
        utilizator_id: currentUser?.id_utilizator || 10,
        utilizator_nume: currentUser?.nume || "Andrei Popescu",
        utilizator_email: currentUser?.email || "student1@univ.ro",
        sala_cod: "C301",
        data_inceput: body.data_inceput || new Date().toISOString(),
        data_sfarsit: body.data_sfarsit || new Date().toISOString(),
        scop: body.scop || "Proiect cercetare",
        stare: "IN_ASTEPTARE",
        created_at: new Date().toISOString(),
      }
      mockReservations = [created, ...mockReservations]
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(created),
      })
    }

    if (path.match(/^\/api\/reservations\/\d+\/(approve|reject|return|cancel)$/) && method === "POST") {
      const id = Number(path.split("/")[3])
      const action = path.split("/")[4]
      const nextState =
        action === "approve"
          ? "APROBATA"
          : action === "reject"
          ? "RESPINSA"
          : action === "return"
          ? "FINALIZATA"
          : "ANULATA"
      mockReservations = mockReservations.map((r) => (r.id === id ? { ...r, stare: nextState } : r))
      const updated = mockReservations.find((r) => r.id === id) || mockReservations[0]
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ...updated, stare: nextState }),
      })
    }

    if (path === "/api/technical-history" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: mockTechnicalHistory,
          total: mockTechnicalHistory.length,
          skip: 0,
          limit: 50,
        }),
      })
    }

    if (path === "/api/technical-history" && method === "POST") {
      const body = req.postDataJSON() || {}
      const created = {
        id: 502,
        resursa_id: body.resursa_id || 1,
        resursa_nume: "Stație GPU NVIDIA RTX 4090 Deep Learning",
        resursa_cod: "HPC-RTX-4090-01",
        utilizator_id: currentUser?.id_utilizator || 30,
        utilizator_nume: currentUser?.nume || "Sorin Enache",
        tip_interventie: body.tip_interventie || "MENTENANTA_PREVENTIVA",
        descriere: body.descriere || "Verificare tehnică periodică",
        stare_anterioara: "DISPONIBILA",
        stare_noua: body.stare_noua || "DISPONIBILA",
        created_at: new Date().toISOString(),
      }
      mockTechnicalHistory = [created, ...mockTechnicalHistory]
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(created),
      })
    }

    if (path === "/api/auth/me" && method === "PATCH") {
      if (!currentUser) {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Neautentificat" }),
        })
      }
      const body = req.postDataJSON() || {}
      currentUser = {
        ...currentUser,
        nume: `${body.first_name || ""} ${body.last_name || ""}`.trim() || currentUser.nume,
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(currentUser),
      })
    }

    if (path === "/api/auth/change-password" && method === "POST") {
      const body = req.postDataJSON() || {}
      if (body.current_password !== "Password123!") {
        return route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Parola curentă este incorectă.", code: "invalid_current_password" }),
        })
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Parola a fost actualizată cu succes." }),
      })
    }

    if (path === "/api/reports/summary" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          scope: currentUser?.rol === "ADMINISTRATOR" ? "global" : "student",
          total_reservations: mockReservations.length,
          reservations_by_status: {
            IN_ASTEPTARE: 1,
            APROBATA: 1,
            FINALIZATA: 0,
            RESPINSA: 0,
            ANULATA: 0,
          },
          approval_rate_pct: 100.0,
          total_resources: 2,
          resources_by_state: { DISPONIBILA: 2, IN_MENTENANTA: 0, DEFECTA: 0 },
          total_technical_entries: mockTechnicalHistory.length,
          top_resources: [
            {
              resursa_id: 1,
              nume: "Stație GPU NVIDIA RTX 4090 Deep Learning",
              cod_inventar: "HPC-RTX-4090-01",
              sala_cod: "C301",
              total_rezervari: 1,
            },
          ],
        }),
      })
    }

    if (path === "/api/reports/reservations.csv" && method === "GET") {
      const csv =
        "\ufeffID,Resursă,Cod inventar,Sală,Solicitant,Email solicitant,Data început,Data sfârșit,Stare,Scop,Motiv respingere\n101,Stație GPU NVIDIA RTX 4090 Deep Learning,HPC-RTX-4090-01,C301,Andrei Popescu,student1@univ.ro,2026-12-10T10:00:00Z,2026-12-10T12:00:00Z,APROBATA,Test,\n"
      return route.fulfill({
        status: 200,
        contentType: "text/csv; charset=utf-8",
        body: csv,
      })
    }

    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], total: 0, skip: 0, limit: 50 }),
    })
  })
}

export { ROLE_USERS }
