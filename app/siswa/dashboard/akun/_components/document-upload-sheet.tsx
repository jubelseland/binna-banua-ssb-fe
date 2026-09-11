"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Cake,
  Check,
  FileCheck2,
  FileText,
  FileUp,
  Globe2,
  House,
  IdCard,
  MapPin,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTranslation } from "@/store/i18n-store";
import {
  createDocumentDraftId,
  DOCUMENT_ACCEPT,
  DOCUMENT_MAX_SIZE,
  getDocumentCategoryOptions,
  getDocumentRegionOptions,
  isSupportedDocument,
  type StudentDocumentCategory,
  type StudentDocumentDraft,
  type StudentDocumentRegion,
} from "../_utils/documents";

type UploadStep = "region" | "category" | "details";

interface DocumentUploadSheetProps {
  onClose: () => void;
  onAdd: (document: StudentDocumentDraft) => void;
}

export function DocumentUploadSheet({ onClose, onAdd }: DocumentUploadSheetProps) {
  const { t, lang } = useTranslation();
  const [step, setStep] = useState<UploadStep>("region");
  const [region, setRegion] = useState<StudentDocumentRegion>("indonesia");
  const [category, setCategory] = useState<StudentDocumentCategory>("identity");
  const [label, setLabel] = useState("");
  const [issuingCountry, setIssuingCountry] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  const regionOptions = getDocumentRegionOptions(lang);
  const categoryOptions = getDocumentCategoryOptions(region, lang);
  const selectedCategory = categoryOptions.find((option) => option.value === category) ?? categoryOptions[0];
  const selectedRegion = regionOptions.find((option) => option.value === region) ?? regionOptions[0];
  const stepNumber = step === "region" ? 1 : step === "category" ? 2 : 3;
  const stepLabel = step === "region"
    ? t("profile_documents_step_region")
    : step === "category"
      ? t("profile_documents_step_category")
      : t("profile_documents_step_details");

  const handleRegionSelect = (nextRegion: StudentDocumentRegion) => {
    setRegion(nextRegion);
    setCategory("identity");
    setLabel("");
    setIssuingCountry(nextRegion === "indonesia" ? "Indonesia" : "");
    setSelectedFile(null);
    setError("");
    setStep("category");
  };

  const handleCategoryContinue = () => {
    setLabel(selectedCategory.label);
    setError("");
    setStep("details");
  };

  const handleFileChange = (file: File | undefined) => {
    setError("");
    if (!file) return;
    if (!isSupportedDocument(file)) {
      setSelectedFile(null);
      setError(t("profile_documents_error_type"));
      return;
    }
    if (file.size > DOCUMENT_MAX_SIZE) {
      setSelectedFile(null);
      setError(t("profile_documents_error_size"));
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = () => {
    if (!issuingCountry.trim()) {
      setError(t("profile_documents_error_country"));
      return;
    }
    if (!selectedFile) {
      setError(t("profile_documents_error_required"));
      return;
    }

    onAdd({
      id: createDocumentDraftId(),
      region,
      category,
      label: label.trim() || selectedCategory.label,
      issuingCountry: issuingCountry.trim(),
      fileName: selectedFile.name,
      fileSize: selectedFile.size,
      fileType: selectedFile.type,
      file: selectedFile,
    });
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      labelledBy="document-upload-title"
      className="rounded-t-[28px]"
    >
      <div className="relative">
        <div className="pr-10">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">
            {t("profile_documents_kicker")}
          </p>
          <h2 id="document-upload-title" className="mt-1 text-xl font-black tracking-tight text-slate-950">
            {step === "region" ? t("profile_documents_region_title") : step === "category" ? t("profile_documents_category_title") : t("profile_documents_details_title")}
          </h2>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            {step === "region" ? t("profile_documents_region_desc") : step === "category" ? t("profile_documents_category_desc") : t("profile_documents_details_desc")}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2" aria-label={`${t("profile_documents_step")} ${stepNumber} ${t("profile_documents_step_of")} 3`}>
          {[1, 2, 3].map((item) => (
            <span
              key={item}
              className={`h-1.5 flex-1 rounded-full transition-colors motion-reduce:transition-none ${item <= stepNumber ? "bg-emerald-500" : "bg-slate-100"}`}
            />
          ))}
          <span className="ml-1 shrink-0 text-[10px] font-bold text-slate-400">{stepNumber}/3 · {stepLabel}</span>
        </div>

        {step === "region" && (
          <div className="mt-5 space-y-3">
            <div className="grid gap-3">
              {regionOptions.map((option) => {
                const isIndonesia = option.value === "indonesia";
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleRegionSelect(option.value)}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition-all hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/20 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
                  >
                    <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${isIndonesia ? "bg-emerald-50 text-emerald-600" : "bg-sky-50 text-sky-600"}`}>
                      {isIndonesia ? <MapPin className="size-5" aria-hidden="true" /> : <Globe2 className="size-5" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-sm font-black text-slate-900">{option.label}</strong>
                      <span className="mt-0.5 block text-[11px] font-medium leading-relaxed text-slate-500">{option.description}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600 motion-reduce:transition-none" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-sky-100 bg-sky-50/80 p-3 text-[11px] font-medium leading-relaxed text-sky-800">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden="true" />
              <span>{t("profile_documents_region_note")}</span>
            </div>
          </div>
        )}

        {step === "category" && (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setStep("region")}
              className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-500 transition-colors hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/25"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {selectedRegion.label}
            </button>
            <div className="space-y-2" role="radiogroup" aria-label={t("profile_documents_category")}>
              {categoryOptions.map((option) => {
                const isSelected = category === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setCategory(option.value)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/20 motion-reduce:transition-none ${isSelected ? "border-emerald-400 bg-emerald-50/70 shadow-[0_4px_14px_rgba(16,185,129,0.08)]" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`}
                  >
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${isSelected ? "bg-white text-emerald-600 shadow-sm" : "bg-slate-50 text-slate-400"}`}>
                      <CategoryGlyph category={option.value} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[11px] font-black text-slate-900">{option.label}</strong>
                      <span className="mt-0.5 block text-[10px] font-medium leading-tight text-slate-500">{option.description}</span>
                    </span>
                    <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${isSelected ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 text-transparent"}`}>
                      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleCategoryContinue}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-[0_8px_18px_rgba(5,150,105,0.2)] transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/30 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {t("profile_documents_next")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {step === "details" && (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setStep("category")}
              className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-500 transition-colors hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/25"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {t("profile_documents_category_title")}
            </button>

            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm"><CategoryGlyph category={category} /></span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-xs font-black text-slate-900">{selectedCategory.label}</strong>
                <span className="block text-[10px] font-medium text-emerald-700">{selectedRegion.label}</span>
              </span>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-extrabold text-slate-700">{t("profile_documents_label")}</span>
                <input
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder={selectedCategory.label}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-extrabold text-slate-700">{t("profile_documents_country")}</span>
                <input
                  value={issuingCountry}
                  onChange={(event) => setIssuingCountry(event.target.value)}
                  placeholder={t("profile_documents_country_placeholder")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                />
              </label>
              <div>
                <span className="mb-1.5 block text-xs font-extrabold text-slate-700">{t("profile_documents_file")}</span>
                <label htmlFor="student-document-upload" className={`flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed px-3.5 py-3.5 transition-colors focus-within:ring-3 focus-within:ring-emerald-500/20 ${selectedFile ? "border-emerald-300 bg-emerald-50/50" : "border-slate-300 bg-slate-50 hover:border-emerald-400 hover:bg-emerald-50/40"}`}>
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ${selectedFile ? "text-emerald-600" : "text-slate-400"}`}>
                    {selectedFile ? <FileCheck2 className="size-5" aria-hidden="true" /> : <FileUp className="size-5" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-xs font-extrabold text-slate-700">{selectedFile?.name || t("profile_documents_choose")}</strong>
                    <span className="mt-0.5 block text-[10px] font-medium text-slate-400">{t("profile_documents_file_help")}</span>
                  </span>
                  <span className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-black text-emerald-700 shadow-sm">{t("profile_documents_browse")}</span>
                  <input id="student-document-upload" type="file" accept={DOCUMENT_ACCEPT} onChange={(event) => handleFileChange(event.target.files?.[0])} className="sr-only" />
                </label>
              </div>
            </div>

            {error && <div role="alert" className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs font-semibold text-rose-700"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{error}</div>}
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[10px] font-medium leading-relaxed text-amber-800">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{t("profile_documents_draft_notice")}</span>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-[0_8px_18px_rgba(5,150,105,0.2)] transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/30 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <Check className="size-4" strokeWidth={3} aria-hidden="true" />
              {t("profile_documents_save_draft")}
            </button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

function CategoryGlyph({ category }: { category: StudentDocumentCategory }) {
  if (category === "identity") return <IdCard className="size-4.5" aria-hidden="true" />;
  if (category === "birth") return <Cake className="size-4.5" aria-hidden="true" />;
  if (category === "family") return <UsersRound className="size-4.5" aria-hidden="true" />;
  if (category === "address") return <House className="size-4.5" aria-hidden="true" />;
  return <FileText className="size-4.5" aria-hidden="true" />;
}
