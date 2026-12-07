import type { RawSeedEntry } from "../../types"
import { AC_PROTOTIPARE } from "./prototipare"
import { AC_ROBOTI } from "./roboti"
import { AC_ENERGETICA_SI_PLC } from "./energetica-si-plc"
import { AC_DRONE_SI_VEHICULE } from "./drone-si-vehicule"
import { AC_DIVERSE } from "./diverse"

/** Resursele departamentului Automatică și Calculatoare (AC). */
export const AC_ENTRIES: RawSeedEntry[] = [
  ...AC_PROTOTIPARE,
  ...AC_ROBOTI,
  ...AC_ENERGETICA_SI_PLC,
  ...AC_DRONE_SI_VEHICULE,
  ...AC_DIVERSE,
]
