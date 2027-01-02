export const guideParams = (name: string) => ({
  name: name === "README" ? undefined : name,
})

export const guidePath = (name: string) =>
  name === "README" ? "/docs" : `/docs/${name}`
