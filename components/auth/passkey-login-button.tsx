"use client";

import { Fingerprint, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { usePasskeyLogin } from "@/lib/auth/use-passkeys";
import { isWebAuthnCancel } from "@/lib/auth/webauthn";
import { useTranslation } from "@/store/i18n-store";

export function PasskeyLoginButton({
  className,
  onFallback,
}: {
  className?: string;
  onFallback?: () => void;
}) {
  const { t } = useTranslation();
  const login = usePasskeyLogin();

  const run = async () => {
    try {
      await login.mutateAsync();
      toast.success(t("passkey_login_success"));
    } catch (error) {
      if (isWebAuthnCancel(error)) {
        onFallback?.();
        return;
      }
      toast.error(t("passkey_login_error"));
      onFallback?.();
    }
  };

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
