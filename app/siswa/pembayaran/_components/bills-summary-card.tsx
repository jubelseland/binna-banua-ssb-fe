"use client";

import { Great_Vibes } from "next/font/google";
import { Wallet } from "lucide-react";
import { formatIdr } from "@/lib/api/payments/payments.catalog";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./bills-summary-card.module.css";

const signature = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

interface BillsSummaryCardProps {
  totalDue: number;
  activeCount: number;
  playKey?: string;
}

export function BillsSummaryCard({ totalDue, activeCount, playKey }: BillsSummaryCardProps) {
  const { t } = useTranslation();
  const animatedTotal = useCountUp(totalDue, undefined, playKey);

  return (
    <div className={styles.card}>
      <div className={styles.foils} aria-hidden>
        <div className={styles.foil} data-layer="back">
          <span className={`${styles.sign} ${signature.className}`}>SSB</span>
        </div>
        <div className={styles.foil} data-layer="front">
          <span className={styles.chip} />
          <span className={`${styles.sign} ${signature.className}`}>Bina Mulia</span>
        </div>
      </div>

      <div className={styles.content}>
        <span className={styles.label}>{t("student_spp_total_to_pay")}</span>
        <p className={styles.amount}>{formatIdr(animatedTotal)}</p>
        <span className={styles.chipCount}>
          <Wallet className="h-3.5 w-3.5" aria-hidden />
          {activeCount} {t("student_spp_active_bills")}
        </span>
      </div>
    </div>
  );
}
