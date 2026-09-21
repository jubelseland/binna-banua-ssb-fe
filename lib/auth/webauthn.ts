import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

export async function hasPlatformPasskey(): Promise<boolean> {
  if (typeof window === "undefined" || !browserSupportsWebAuthn()) return false;
  try {
    return await platformAuthenticatorIsAvailable();
  } catch {
    return false;
  }
}

export function isWebAuthnCancel(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String(error.name) : "";
  return name === "NotAllowedError" || name === "AbortError";
}

export function deviceLabel(): string {
  if (typeof navigator === "undefined") return "Perangkat";
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Mac/.test(ua)) return "Mac";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  return "Perangkat ini";
}

export async function createPlatformPasskey(
  options: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const credential = await startRegistration({
    optionsJSON: options as unknown as PublicKeyCredentialCreationOptionsJSON,
  });
  return credential as unknown as Record<string, unknown>;
}

export async function getPlatformPasskey(
  options: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const credential = await startAuthentication({
    optionsJSON: {
      timeout: 60_000,
      ...options,
    } as PublicKeyCredentialRequestOptionsJSON,
  });
  return credential as unknown as Record<string, unknown>;
}
