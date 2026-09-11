import type { LanguageCode } from "@/lib/i18n/dictionaries";

export type StudentDocumentCategory =
  | "identity"
  | "birth"
  | "family"
  | "address"
  | "other";

export type StudentDocumentRegion = "indonesia" | "international";

export interface StudentDocumentDraft {
  id: string;
  region: StudentDocumentRegion;
  category: StudentDocumentCategory;
  label: string;
  issuingCountry: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  file: File;
}

interface DocumentCategoryOption {
  value: StudentDocumentCategory;
  label: string;
  description: string;
  examples: string;
}

interface DocumentRegionOption {
  value: StudentDocumentRegion;
  label: string;
  description: string;
}

const DOCUMENT_REGION_OPTIONS: Record<
  StudentDocumentRegion,
  { id: DocumentRegionOption; en: DocumentRegionOption }
> = {
  indonesia: {
    id: {
      value: "indonesia",
      label: "Indonesia",
      description: "KTP/KIA, KK, akta kelahiran, dan dokumen lokal lain",
    },
    en: {
      value: "indonesia",
      label: "Indonesia",
      description: "KTP/KIA, family card, birth certificate, and local documents",
    },
  },
  international: {
    id: {
      value: "international",
      label: "Internasional",
      description: "Passport, national ID, family register, dan padanannya",
    },
    en: {
      value: "international",
      label: "International",
      description: "Passport, national ID, family register, and equivalents",
    },
  },
};

const DOCUMENT_CATEGORY_OPTIONS: Record<
  StudentDocumentRegion,
  Record<StudentDocumentCategory, { id: DocumentCategoryOption; en: DocumentCategoryOption }>
> = {
  indonesia: {
    identity: {
      id: {
        value: "identity",
        label: "KTP / KIA",
        description: "Identitas resmi siswa",
        examples: "KTP untuk dewasa · KIA untuk anak",
      },
      en: {
        value: "identity",
        label: "KTP / KIA",
        description: "Official student identity",
        examples: "KTP for adults · KIA for children",
      },
    },
    family: {
      id: {
        value: "family",
        label: "Kartu Keluarga (KK)",
        description: "Bukti hubungan keluarga atau wali",
        examples: "KK atau dokumen wali",
      },
      en: {
        value: "family",
        label: "Family Card (KK)",
        description: "Proof of family or guardian relationship",
        examples: "KK or guardian document",
      },
    },
    birth: {
      id: {
        value: "birth",
        label: "Akta kelahiran",
        description: "Bukti tanggal dan tempat lahir",
        examples: "Akta kelahiran siswa",
      },
      en: {
        value: "birth",
        label: "Birth certificate",
        description: "Proof of birth date and place",
        examples: "Student birth certificate",
      },
    },
    address: {
      id: {
        value: "address",
        label: "Bukti alamat",
        description: "Bukti alamat tempat tinggal saat ini",
        examples: "KK, surat domisili, atau tagihan utilitas",
      },
      en: {
        value: "address",
        label: "Address proof",
        description: "Proof of current residence",
        examples: "KK, residence letter, or utility bill",
      },
    },
    other: {
      id: {
        value: "other",
        label: "Dokumen lain",
        description: "Dokumen tambahan yang diminta official",
        examples: "Surat atau sertifikat pendukung",
      },
      en: {
        value: "other",
        label: "Other document",
        description: "Additional document requested by the official team",
        examples: "Supporting letter or certificate",
      },
    },
  },
  international: {
    identity: {
      id: {
        value: "identity",
        label: "Passport / national ID",
        description: "Identitas resmi siswa",
        examples: "Passport atau kartu identitas nasional",
      },
      en: {
        value: "identity",
        label: "Passport / national ID",
        description: "Official student identity",
        examples: "Passport or national identity card",
      },
    },
    birth: {
      id: {
        value: "birth",
        label: "Birth certificate",
        description: "Bukti tanggal dan tempat lahir",
        examples: "Birth certificate atau padanannya",
      },
      en: {
        value: "birth",
        label: "Birth certificate",
        description: "Proof of birth date and place",
        examples: "Birth certificate or equivalent",
      },
    },
    family: {
      id: {
        value: "family",
        label: "Family / guardian proof",
        description: "Bukti hubungan keluarga atau wali",
        examples: "Family register atau dokumen wali",
      },
      en: {
        value: "family",
        label: "Family / guardian proof",
        description: "Proof of family or guardian relationship",
        examples: "Family register or guardian document",
      },
    },
    address: {
      id: {
        value: "address",
        label: "Proof of address",
        description: "Bukti alamat tempat tinggal saat ini",
        examples: "Utility bill atau residence permit",
      },
      en: {
        value: "address",
        label: "Proof of address",
        description: "Proof of current residence",
        examples: "Utility bill or residence permit",
      },
    },
    other: {
      id: {
        value: "other",
        label: "Other official document",
        description: "Dokumen tambahan yang diminta official",
        examples: "Surat atau sertifikat pendukung",
      },
      en: {
        value: "other",
        label: "Other official document",
        description: "Additional document requested by the official team",
        examples: "Supporting letter or certificate",
      },
    },
  },
};

const DOCUMENT_CATEGORY_ORDER: Record<StudentDocumentRegion, StudentDocumentCategory[]> = {
  indonesia: ["identity", "family", "birth", "address", "other"],
  international: ["identity", "birth", "family", "address", "other"],
};

export function getDocumentRegionOptions(
  lang: LanguageCode,
): DocumentRegionOption[] {
  return Object.values(DOCUMENT_REGION_OPTIONS).map((option) => option[lang]);
}

export function getDocumentRegionOption(
  region: StudentDocumentRegion,
  lang: LanguageCode,
) {
  return DOCUMENT_REGION_OPTIONS[region][lang];
}

export function getDocumentCategoryOptions(
  region: StudentDocumentRegion,
  lang: LanguageCode,
): DocumentCategoryOption[] {
  return DOCUMENT_CATEGORY_ORDER[region].map((category) => DOCUMENT_CATEGORY_OPTIONS[region][category][lang]);
}

export function getDocumentCategoryOption(
  category: StudentDocumentCategory,
  region: StudentDocumentRegion,
  lang: LanguageCode,
) {
  return DOCUMENT_CATEGORY_OPTIONS[region][category][lang];
}

export function formatDocumentSize(bytes: number, lang: LanguageCode) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  const size = (bytes / (1024 * 1024)).toFixed(1);
  return lang === "id" ? `${size} MB` : `${size} MB`;
}

export function createDocumentDraftId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `document-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
export const DOCUMENT_MAX_SIZE = 10 * 1024 * 1024;

export function isSupportedDocument(file: File) {
  const extension = file.name.toLowerCase().split(".").pop();
  return ["application/pdf", "image/jpeg", "image/png"].includes(file.type)
    || ["pdf", "jpg", "jpeg", "png"].includes(extension ?? "");
}
