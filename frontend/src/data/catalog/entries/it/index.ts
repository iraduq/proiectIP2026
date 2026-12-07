import type { RawSeedEntry } from "../../types"
import { IT_CALCULATOARE } from "./calculatoare"
import { IT_KITURI_IOT } from "./kituri-iot"
import { IT_RETELISTICA_SI_CYBER } from "./retelistica-si-cyber"
import { IT_DIVERSE } from "./diverse"

/** Resursele departamentului Calculatoare (IT). */
export const IT_ENTRIES: RawSeedEntry[] = [
  ...IT_CALCULATOARE,
  ...IT_KITURI_IOT,
  ...IT_RETELISTICA_SI_CYBER,
  ...IT_DIVERSE,
]
