import * as oidc from "openid-client"
import { z } from "zod/mini"

import { AuthRejected } from "../types"
import type { PageHints, RedirectProvider, Tokens } from "../types"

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

export function unverifiedRealmRoles(accessToken: string): string[] {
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
  const refreshLifetime = Number(response.refresh_expires_in)
  if (!refreshToken || lifetime === undefined) {
    throw new Error("Keycloak sent no refresh token or no expiry")
  }
  return {
    accessToken: response.access_token,
    refreshToken,
    expiresAt: Date.now() + lifetime * 1000,
    refreshExpiresAt:
      refreshLifetime > 0 ? Date.now() + refreshLifetime * 1000 : undefined,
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

const pageParameters = ({ locale, theme }: PageHints) => ({
  ui_locales: locale,
  theme,
})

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
        discovery = undefined
        throw error
      })
    return discovery
  }

  return {
    kind: "redirect",
    name: "Keycloak",
    start: async (redirectUri, hints) => {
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
        ...pageParameters(hints),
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
          roles: unverifiedRealmRoles(response.access_token),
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
    signOut: async (refreshToken) => {
      await oidc.tokenRevocation(await config(), refreshToken, {
        token_type_hint: "refresh_token",
      })
    },
    signOutUrl: async (returnTo, hints) =>
      oidc.buildEndSessionUrl(await config(), {
        post_logout_redirect_uri: returnTo,
        ...pageParameters(hints),
      }).href,
  }
}
