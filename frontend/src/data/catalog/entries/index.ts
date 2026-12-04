import type { RawSeedEntry } from "../types"
import { IT_ENTRIES } from "./it"
import { ETC_ENTRIES } from "./etc"
import { AC_ENTRIES } from "./ac"

export const RAW_ENTRIES: RawSeedEntry[] = [
  ...IT_ENTRIES,
  ...ETC_ENTRIES,
  ...AC_ENTRIES,
]
