import type { Resource } from "../../types"
import { ALL_CATALOG_ITEMS } from "./index"
import type { CatalogCardItem } from "./types"

const TAB_BY_KEYWORD: [string, string][] = [
  ["Calculatoare", "Calculatoare"],
  ["Robotic", "Roboți"],
  ["IoT", "Kituri IoT"],
  ["Aparatur", "Instrumente"],
  ["Imprimare", "Prototipare"],
  ["Drone", "Drone și vehicule"],
  ["Rețelistic", "Rețelistică și cyber"],
  ["Optoelectronic", "Optoelectronică"],
  ["Biomed", "Biomed și VR"],
  ["Energetic", "Energetică și PLC"],
]

export const DEFAULT_RESOURCE_IMAGE = ALL_CATALOG_ITEMS[0]?.imageUrl ?? ""

export function categoryTabFor(categoryName?: string | null): string {
  const name = categoryName ?? ""
  return TAB_BY_KEYWORD.find(([kw]) => name.includes(kw))?.[1] ?? name
}

/** Construiește cardul din resursa REALĂ (id-ul rămâne cel din baza de date). */
export function resourceToCatalogItem(res: Resource): CatalogCardItem {
  const extra = ALL_CATALOG_ITEMS.find((i) => i.code === res.cod_inventar)
  const room = res.sala_cod || res.sala_nume || "—"
  const available = res.stare_tehnica === "DISPONIBILA"
  const firstSpec = (res.specificatii ?? "").split(",")[0].trim()
  return {
    id: res.id,
    code: res.cod_inventar,
    name: res.nume,
    specsAndRoom: [firstSpec, room].filter(Boolean).join(" · "),
    categoryTag: categoryTabFor(res.categorie_nume),
    department: res.departament_nume || "—",
    specializare: extra?.specializare || res.departament_nume || "—",
    roomLabel: room,
    statusBadge: available ? "Disponibil" : "Indisponibil",
    stareTehnica: res.stare_tehnica,
    buttonLabel: available ? "Rezervă resursa" : "Vezi detalii",
    imageUrl: res.imagine_url || extra?.imageUrl || DEFAULT_RESOURCE_IMAGE,
    specs: res.specificatii
      ? [{ label: "Specificații", value: res.specificatii }]
      : (extra?.specs ?? []),
  }
}
