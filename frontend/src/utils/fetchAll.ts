interface Page<T> {
  items: T[]
  total: number
}

/** Parcurge toate paginile unui endpoint paginat (skip/limit) și întoarce lista completă. */
export async function fetchAll<T>(
  load: (params: { skip: number; limit: number }) => Promise<Page<T>>,
  pageSize = 100
): Promise<T[]> {
  const all: T[] = []
  let skip = 0
  for (;;) {
    const page = await load({ skip, limit: pageSize })
    all.push(...page.items)
    skip += pageSize
    if (all.length >= page.total || page.items.length === 0) return all
  }
}
