type Role = "owner" | "editor" | "viewer"

export const people: {
  name: string
  email: string
  role: Role
  online: boolean
}[] = [
  { name: "Mai Trần", email: "mai@example.com", role: "owner", online: true },
  {
    name: "Jonas Weber",
    email: "jonas@example.com",
    role: "editor",
    online: true,
  },
  {
    name: "Alexandria Papadopoulou-Montgomery",
    email: "alexandria@example.com",
    role: "editor",
    online: false,
  },
  {
    name: "Ravi Patel",
    email: "ravi@example.com",
    role: "viewer",
    online: false,
  },
]

export const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
