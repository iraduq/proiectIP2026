import type { RawSeedEntry } from "../../types"
import { ETC_INSTRUMENTE } from "./instrumente"
import { ETC_OPTOELECTRONICA } from "./optoelectronica"
import { ETC_ENERGETICA_SI_PLC } from "./energetica-si-plc"
import { ETC_RETELISTICA_SI_CYBER } from "./retelistica-si-cyber"
import { ETC_DIVERSE } from "./diverse"

/** Resursele departamentului Electronică și Telecomunicații (ETC). */
export const ETC_ENTRIES: RawSeedEntry[] = [
  ...ETC_INSTRUMENTE,
  ...ETC_OPTOELECTRONICA,
  ...ETC_ENERGETICA_SI_PLC,
  ...ETC_RETELISTICA_SI_CYBER,
  ...ETC_DIVERSE,
]
