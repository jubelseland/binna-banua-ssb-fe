"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslation } from "@/store/i18n-store";
import { WARN_SEC } from "@/store/idle-session-store";
import styles from "./session-expiry-overlay.module.css";

const RING = 2 * Math.PI * 54;

export function SessionExpiryOverlay({
  open,
  remaining,
  onStay,
}: {
  open: boolean;
  remaining: number;
  onStay: () => void;
}) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const progress = Math.max(0, remaining / WARN_SEC);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={styles.scrim}
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: [0.2, 0, 0, 1] }}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="session-expiry-title"
          aria-describedby="session-expiry-body"
        >
          <motion.div
            className={styles.card}
            initial={reduceMotion ? false : { y: 28, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: 16, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.12 : 0.34, ease: [0.2, 0, 0, 1] }}
          >
            <p className={styles.kicker}>{t("session_idle_kicker")}</p>
            <div className={styles.clock}>
              <svg viewBox="0 0 128 128" className={styles.ring} aria-hidden="true">
                <circle className={styles.track} cx="64" cy="64" r="54" />
                <circle
                  className={styles.progress}
                  cx="64"
                  cy="64"
                  r="54"
                  strokeDasharray={RING}
                  strokeDashoffset={RING * (1 - progress)}
                />
              </svg>
              <span className={styles.seconds} aria-live="assertive">
                {remaining}
              </span>
            </div>
            <h2 id="session-expiry-title" className={styles.title}>
              {t("session_idle_title")}
            </h2>
            <p id="session-expiry-body" className={styles.body}>
              {t("session_idle_body")}
            </p>
            <button type="button" className={styles.stay} onClick={onStay}>
              {t("session_idle_stay")}
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
