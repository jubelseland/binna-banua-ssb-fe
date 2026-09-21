"use client";

import { useEffect, useRef } from "react";
import { Fingerprint, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { usePasskeyLogin } from "@/lib/auth/use-passkeys";
import { isWebAuthnCancel } from "@/lib/auth/webauthn";
import { useTranslation } from "@/store/i18n-store";

let didAutoStartPasskey = false;

export function PasskeyLoginButton({
  className,
  autoStart = false,
}: {
  className?: string;
  autoStart?: boolean;
}) {
  const { t } = useTranslation();
  const login = usePasskeyLogin();
  const pending = useRef(false);

  const run = async () => {
    if (pending.current || login.isPending) return;
    pending.current = true;
    try {
      await login.mutateAsync();
      toast.success(t("passkey_login_success"));
    } catch (error) {
      if (!isWebAuthnCancel(error)) {
        toast.error(
          error instanceof Error ? error.message : t("passkey_login_error"),
        );
      }
    } finally {
      pending.current = false;
    }
  };

  useEffect(() => {
    if (!autoStart || didAutoStartPasskey) return;
    didAutoStartPasskey = true;
    void run();
    // First paint only: iOS still shows its own Face ID sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={login.isPending}
      className={className}
    >
      {login.isPending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : (
        <Fingerprint className="size-4" />
      )}
      <span>
        {login.isPending ? t("passkey_login_pending") : t("passkey_login")}
      </span>
    </button>
  );
}
