const base = Number(process.env.E2E_PORT ?? "4173")

export const ports = {
  web: base,
  backend: base + 1,
  secondWeb: base + 2,
  brokenWeb: base + 3,
  webWithoutSecret: base + 4,
  bareWeb: base + 5,
  dashboard: base + 10,
  brokenDashboard: base + 13,
  bareDashboard: base + 15,
  lostDashboard: base + 16,
}

export const originOf = (name: keyof typeof ports) =>
  `http://localhost:${ports[name]}`
