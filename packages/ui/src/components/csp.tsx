import { CSPProvider } from "@base-ui/react/csp-provider"
import { createContext, use } from "react"
import type { ReactNode } from "react"

const NonceContext = createContext<string | undefined>(undefined)

export const useNonce = () => use(NonceContext)

/** Lets the `<style>` and `<script>` elements of the components pass the Content Security Policy. */
export function NonceProvider({
  nonce,
  children,
}: {
  nonce: string | undefined
  children: ReactNode
}) {
  return (
    <NonceContext value={nonce}>
      <CSPProvider nonce={nonce} disableStyleElements>
        {children}
      </CSPProvider>
    </NonceContext>
  )
}
