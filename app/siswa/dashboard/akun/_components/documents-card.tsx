"use client";

import { FileCheck2, FileText, Plus } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { StudentDocumentDraft } from "../_utils/documents";
import { formatDocumentSize, getDocumentCategoryOption, getDocumentRegionOption } from "../_utils/documents";
import { AccountCard, CardHeading, CardIcon } from "./account-card";

interface DocumentsCardProps {
  documents: StudentDocumentDraft[];
  onAdd: () => void;
  onRemove: (id: string) => void;
}

export function DocumentsCard({ documents, onAdd, onRemove }: DocumentsCardProps) {
  const { t, lang } = useTranslation();

  return (
    <AccountCard>
      <CardHeading
        icon={<CardIcon tone="emerald"><FileCheck2 className="size-5" /></CardIcon>}
        title={t("profile_documents_title")}
        description={t("profile_documents_desc")}
        action={(
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/25"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {t("profile_documents_add")}
          </button>
        )}
      />

      {documents.length === 0 ? (
        <button
          type="button"
          onClick={onAdd}
          className="group flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/25"
        >
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm transition-colors group-hover:text-emerald-600">
            <FileText className="size-5" aria-hidden="true" />
          </span>
          <strong className="mt-3 text-sm font-extrabold text-slate-700">{t("profile_documents_empty_title")}</strong>
          <span className="mt-1 text-[11px] text-slate-400">{t("profile_documents_empty_desc")}</span>
        </button>
      ) : (
        <div className="space-y-2.5">
          {documents.map((document) => {
            const category = getDocumentCategoryOption(document.category, document.region, lang);
            const region = getDocumentRegionOption(document.region, lang);
            return (
              <div key={document.id} className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                  <FileText className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="truncate text-sm font-extrabold text-slate-800">{document.label || category.label}</strong>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">{t("profile_documents_draft")}</span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-slate-500">{document.fileName}</p>
                  <p className="mt-1 text-[10px] font-medium text-slate-400">
                    {region.label} · {category.label}{document.issuingCountry ? ` · ${document.issuingCountry}` : ""} · {formatDocumentSize(document.fileSize, lang)}
                  </p>
                  <p className="mt-2 text-[10px] font-semibold text-amber-700">{t("profile_documents_not_submitted")}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(document.id)}
                  className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/25"
                  aria-label={`${t("profile_documents_remove")} ${document.fileName}`}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AccountCard>
  );
}
