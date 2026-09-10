"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { Check, ChevronRight, Trash2 } from "lucide-react";
import {
  formatNotificationTime,
  getNotificationActionLabel,
  getNotificationBody,
  getNotificationHref,
  getNotificationTitle,
  getNotificationVisual,
  isNotificationUnread,
} from "@/lib/api/notifications/notifications.catalog";
import type { PwaNotification } from "@/lib/api/notifications/notifications.schemas";
import type { RolePathPrefix } from "@/lib/nav/role-nav";
import { useTranslation } from "@/store/i18n-store";

type ExitIntent = "read" | "delete" | null;

interface NotificationCardProps {
  notification: PwaNotification;
  rolePrefix?: RolePathPrefix;
  peek?: boolean;
  exitKind?: ExitIntent;
  onOpen: (notification: PwaNotification) => void;
  onMarkRead: (notification: PwaNotification) => void;
  onDelete: (notification: PwaNotification) => void;
}

const READ_THRESHOLD = 88;
const DELETE_THRESHOLD = -88;
const FLICK_VELOCITY = 680;

export function NotificationCard({
  notification,
  rolePrefix = "/siswa",
  peek = false,
  exitKind = null,
  onOpen,
  onMarkRead,
  onDelete,
}: NotificationCardProps) {
  const { t, lang } = useTranslation();
  const x = useMotionValue(0);
  const dragRef = useRef(0);
  const [readFlash, setReadFlash] = useState(false);

  const unread = isNotificationUnread(notification);
  const visual = getNotificationVisual(notification);
  const Icon = visual.icon;
  const href = getNotificationHref(notification, rolePrefix);
  const title = getNotificationTitle(notification, t("student_notif_untitled"), lang);
  const body = getNotificationBody(notification, lang);
  const actionLabel = href ? getNotificationActionLabel(notification, t("student_notif_open"), lang) : null;

  const leftOpacity = useTransform(x, [12, READ_THRESHOLD], [0.18, 1]);
  const rightOpacity = useTransform(x, [-READ_THRESHOLD, -12], [1, 0.18]);
  const leftScale = useTransform(x, [0, READ_THRESHOLD], [0.86, 1]);
  const rightScale = useTransform(x, [-READ_THRESHOLD, 0], [1, 0.86]);

  useEffect(() => {
    if (!peek) return;
    const controls = animate(x, [0, 30, 0, -26, 0], {
      duration: 1.35,
      ease: "easeInOut",
      times: [0, 0.28, 0.5, 0.78, 1],
    });
    return () => controls.stop();
  }, [peek, x]);

  const settle = () => {
    animate(x, 0, { type: "spring", stiffness: 420, damping: 34 });
  };

  const flashRead = () => {
    setReadFlash(true);
    window.setTimeout(() => setReadFlash(false), 520);
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    const offsetX = info.offset.x;
    const velocityX = info.velocity.x;

    if (unread && (offsetX > READ_THRESHOLD || velocityX > FLICK_VELOCITY)) {
      flashRead();
      onMarkRead(notification);
      settle();
      return;
    }

    if (offsetX < DELETE_THRESHOLD || velocityX < -FLICK_VELOCITY) {
      onDelete(notification);
      return;
    }

    settle();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        exitKind === "delete"
          ? { opacity: 0, x: -108, scale: 0.96, transition: { duration: 0.28, ease: "easeIn" } }
          : { opacity: 0, x: 84, scale: 0.97, transition: { duration: 0.26, ease: "easeIn" } }
      }
      transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}
      className="relative overflow-hidden rounded-[22px]"
    >
      <div className="absolute inset-0 flex">
        <motion.div
          style={{ opacity: leftOpacity, scale: leftScale }}
          className="flex flex-1 items-center gap-2 bg-sky-500 px-5 text-white"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-white/15">
            <Check className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-bold tracking-wide uppercase">
            {unread ? t("student_notif_swipe_read") : t("student_notif_already_read")}
          </span>
        </motion.div>
        <motion.div
          style={{ opacity: rightOpacity, scale: rightScale }}
          className="flex flex-1 items-center justify-end gap-2 bg-rose-500 px-5 text-white"
        >
          <span className="text-[11px] font-bold tracking-wide uppercase">
            {t("student_notif_swipe_delete")}
          </span>
          <span className="flex size-9 items-center justify-center rounded-full bg-white/15">
            <Trash2 className="size-4" aria-hidden="true" />
          </span>
        </motion.div>
      </div>

      <motion.article
        drag="x"
        dragDirectionLock
        dragElastic={0.18}
        dragConstraints={{ left: -168, right: unread ? 168 : 36 }}
        dragMomentum={false}
        style={{ x }}
        onDragStart={() => {
          dragRef.current = 0;
        }}
        onDrag={(_, info) => {
          dragRef.current = Math.max(dragRef.current, Math.abs(info.offset.x));
        }}
        onDragEnd={handleDragEnd}
        onTap={() => {
          if (dragRef.current > 10) return;
          onOpen(notification);
        }}
        onClick={() => {
          if (dragRef.current > 10) return;
          onOpen(notification);
        }}
        role={href ? "link" : "button"}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen(notification);
          }
        }}
        className={`relative cursor-pointer overflow-hidden rounded-[22px] border bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.05)] transition-colors ${
          unread
            ? "border-sky-300 bg-linear-to-br from-sky-50/80 via-white to-white"
            : "border-slate-200/80"
        }`}
      >
        <span
          className={`absolute inset-y-0 left-0 w-1.5 ${unread ? "bg-sky-500" : "bg-transparent"}`}
          aria-hidden="true"
        />

        <div className="flex items-center justify-between gap-3 pl-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${visual.badgeClass}`}
          >
            <Icon className="size-3" aria-hidden="true" />
            {t(visual.labelKey)}
          </span>
          <div className="flex items-center gap-2">
            <time className="text-[11px] text-slate-400">
              {formatNotificationTime(notification.created_at, lang)}
            </time>
            <AnimatePresence initial={false}>
              {unread ? (
                <motion.span
                  key="unread-badge"
                  initial={{ scale: 0.7, opacity: 0, y: -4 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.7, opacity: 0, y: -4 }}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-[0_0_0_3px_rgba(14,165,233,0.16)]"
                >
                  <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
                  {t("student_notif_unread_badge")}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-3.5 pl-1">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl border ${visual.iconClass}`}
          >
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              className={`text-sm leading-snug tracking-tight ${
                unread ? "font-extrabold text-slate-900" : "font-semibold text-slate-600"
              }`}
            >
              {title}
            </h3>
            {body ? (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{body}</p>
            ) : null}
            {actionLabel ? (
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-600">
                <span>{actionLabel}</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </span>
            ) : null}
          </div>
        </div>

        <AnimatePresence>
          {readFlash ? (
            <motion.div
              key="read-flash"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-sky-500/12 backdrop-blur-[1px]"
            >
              <motion.span
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                className="flex items-center gap-2 rounded-full bg-sky-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg"
              >
                <Check className="size-3.5" aria-hidden="true" />
                {t("student_notif_toast_read")}
              </motion.span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.article>
    </motion.div>
  );
}
