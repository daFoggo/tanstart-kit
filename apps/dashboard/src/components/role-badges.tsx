import { Badge } from "@workspace/ui/components/badge"
import { TableMissing } from "@workspace/ui/components/table"

import { m } from "@/paraglide/messages"

export function RoleBadges({ roles }: { roles: string[] }) {
  if (roles.length === 0) return <TableMissing>{m.no_roles()}</TableMissing>
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((role) => (
        <Badge key={role} variant="secondary">
          {role}
        </Badge>
      ))}
    </div>
  )
}
