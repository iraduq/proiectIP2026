// Descrierea rolurilor (documentație afișată administratorului) și etichete de stare.

export interface RbacRole {
  rol: string
  permisiuni: string
  restrictii: string
}

export const RBAC_MATRIX: RbacRole[] = [
  { rol: "Student", permisiuni: "Catalog, rezervări proprii (max 4 active), consultare structură academică", restrictii: "Fără acces la inventar, aprobări sau jurnal tehnic" },
  { rol: "Profesor", permisiuni: "Catalog, rezervări proprii și pentru grupe, consultare structură", restrictii: "Fără aprobări de cereri și fără jurnal tehnic" },
  { rol: "Responsabil laborator", permisiuni: "Aprobă/respinge cereri, predare și retur, stare tehnică și jurnal pentru sălile sale", restrictii: "Fără acces la alte laboratoare și fără administrarea structurii" },
  { rol: "Administrator", permisiuni: "Structură academică, săli, resurse, rezervări și desemnarea responsabililor", restrictii: "Nu este necesar pentru fluxul zilnic de predare/retur" },
]

export const STARE_LABELS: Record<string, string> = {
  DISPONIBILA: "Disponibil",
  DEFECTA: "Defect",
  IN_MENTENANTA: "Mentenanță",
}
