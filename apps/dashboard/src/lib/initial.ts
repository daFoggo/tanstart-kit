export const initial = (name: string) =>
  Array.from(new Intl.Segmenter().segment(name))[0]?.segment.toUpperCase()
