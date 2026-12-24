import * as oidc from "openid-client"
import { z } from "zod/mini"

import { AuthRejected } from "../types"
import type { RedirectProvider, Tokens } from "../types"

type Options = { issuer: string; clientId: string; clientSecret: string }

const claimsSchema = z.object({
  sub: z.string(),
  name: z.optional(z.string()),
  preferred_username: z.optional(z.string()),
  email: z.optional(z.string()),
})

const accessTokenSchema = z.object({
  realm_access: z.object({ roles: z.array(z.string()) }),
})

// why: Keycloak puts roles only in the access token. The signature is not checked,
// so pass only a token that came straight from the token endpoint.
export function realmRoles(accessToken: string): string[] {
  try {
    const payload = accessToken.split(".")[1] ?? ""
    const claims: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    )
    return accessTokenSchema.parse(claims).realm_access.roles
  } catch {
    return []
  }
}

function toTokens(
  response: oidc.TokenEndpointResponse & oidc.TokenEndpointResponseHelpers,
  previous?: string
): Tokens {
  const refreshToken = response.refresh_token ?? previous
  const lifetime = response.expiresIn()
  if (!refreshToken || lifetime === undefined) {
    throw new Error("Keycloak sent no refresh token or no expiry")
  }
  return {
    accessToken: response.access_token,
    refreshToken,
    expiresAt: Date.now() + lifetime * 1000,
  }
}

function rejectInvalidGrant(error: unknown): never {
  if (
    error instanceof oidc.ResponseBodyError &&
    error.error === "invalid_grant"
  ) {
    throw new AuthRejected("invalid_grant", { cause: error })
  }
  throw error
}

export function keycloak(options: Options): RedirectProvider {
  let discovery: Promise<oidc.Configuration> | undefined
  function config() {
    discovery ??= oidc
      .discovery(
        new URL(options.issuer),
        options.clientId,
        options.clientSecret,
        undefined,
        {
          timeout: 10,
          execute: options.issuer.startsWith("http:")
            ? // oxlint-disable-next-line typescript/no-deprecated -- deprecated only as a warning; Keycloak on localhost has no TLS
              [oidc.allowInsecureRequests]
            : [],
        }
      )
      .catch((error: unknown) => {
        discovery = undefined // why: the next request tries again
        throw error
      })
    return discovery
  }

  return {
    kind: "redirect",
    name: "Keycloak",
    start: async (redirectUri) => {
      const check = {
        state: oidc.randomState(),
        nonce: oidc.randomNonce(),
        codeVerifier: oidc.randomPKCECodeVerifier(),
      }
      const url = oidc.buildAuthorizationUrl(await config(), {
        redirect_uri: redirectUri,
        scope: "openid profile email",
        state: check.state,
        nonce: check.nonce,
        code_challenge: await oidc.calculatePKCECodeChallenge(
          check.codeVerifier
        ),
        code_challenge_method: "S256",
      })
      return { url: url.href, check }
    },
    finish: async (callbackUrl, check) => {
      const response = await oidc
        .authorizationCodeGrant(await config(), callbackUrl, {
          expectedState: check.state,
          expectedNonce: check.nonce,
          pkceCodeVerifier: check.codeVerifier,
          idTokenExpected: true,
        })
        .catch(rejectInvalidGrant)
      const claims = claimsSchema.parse(response.claims())
      return {
        tokens: toTokens(response),
        user: {
          id: claims.sub,
          name: claims.name ?? claims.preferred_username ?? claims.sub,
          email: claims.email ?? null,
          roles: realmRoles(response.access_token),
        },
      }
    },
    refresh: async (refreshToken) =>
      toTokens(
        await oidc
          .refreshTokenGrant(await config(), refreshToken)
          .catch(rejectInvalidGrant),
        refreshToken
      ),
    // why: revoking the refresh token ends the whole Keycloak session.
    signOut: async (refreshToken) => {
      await oidc.tokenRevocation(await config(), refreshToken, {
        token_type_hint: "refresh_token",
      })
    },
  }
}
