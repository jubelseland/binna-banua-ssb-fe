"use client";

import { NotificationInbox } from "@/components/notifications/notification-inbox";
import { useTranslation } from "@/store/i18n-store";

export default function CoachNotificationsPage() {
  const { t } = useTranslation();

  return (
    <NotificationInbox
      title={t("coach_notif_title")}
      homeHref="/pelatih/dashboard"
      emptyDesc={t("coach_notif_empty_desc")}
    />
  );
}
