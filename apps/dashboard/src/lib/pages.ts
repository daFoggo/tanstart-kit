export const PAGE_SIZE = 10

export const lastPage = (total: number) =>
  Math.max(Math.ceil(total / PAGE_SIZE), 1)
