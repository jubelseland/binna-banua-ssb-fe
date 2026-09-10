"use client";

import { NotificationInbox } from "@/components/notifications/notification-inbox";
import { useTranslation } from "@/store/i18n-store";

export default function StudentNotificationsPage() {
  const { t } = useTranslation();

  return (
    <NotificationInbox
      title={t("student_notif_title")}
      homeHref="/siswa/dashboard"
      emptyDesc={t("student_notif_empty_desc")}
    />
  );
}
