import type {
  StudentDocumentTypeView,
  StudentDocumentView,
} from "@/lib/api/students/student-documents.adapter";

export type StudentDocumentRegion = "indonesia" | "international";

const DOCUMENT_TYPE_CODES_BY_REGION: Record<StudentDocumentRegion, string[]> = {
  indonesia: ["family_card", "birth_certificate"],
  international: ["passport", "foreign_birth_certificate"],
};

export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
export const DOCUMENT_MAX_SIZE = 10 * 1024 * 1024;

export function filterDocumentTypesByRegion(
  documentTypes: StudentDocumentTypeView[],
  region: StudentDocumentRegion,
) {
  const allowedCodes = DOCUMENT_TYPE_CODES_BY_REGION[region];

  return documentTypes.filter((documentType) => allowedCodes.includes(documentType.code));
}

export function inferDocumentRegionFromUploadedTypes(
  documentTypes: StudentDocumentTypeView[],
): StudentDocumentRegion | null {
  const hasIndonesiaDocument = documentTypes.some(
    (documentType) => documentType.isUploaded && DOCUMENT_TYPE_CODES_BY_REGION.indonesia.includes(documentType.code),
  );
  const hasInternationalDocument = documentTypes.some(
    (documentType) => documentType.isUploaded && DOCUMENT_TYPE_CODES_BY_REGION.international.includes(documentType.code),
  );

  if (hasIndonesiaDocument === hasInternationalDocument) return null;

  return hasIndonesiaDocument ? "indonesia" : "international";
}

export function inferDocumentRegionFromDocuments(
  documents: StudentDocumentView[],
): StudentDocumentRegion | null {
  const hasIndonesiaDocument = documents.some((document) =>
    ["family_card", "birth_certificate"].includes(document.typeCode ?? ""),
  );
  const hasInternationalDocument = documents.some((document) =>
    ["passport", "foreign_birth_certificate"].includes(document.typeCode ?? ""),
  );

  if (hasIndonesiaDocument === hasInternationalDocument) return null;

  return hasIndonesiaDocument ? "indonesia" : "international";
}

export function isSupportedDocument(file: File) {
  const extension = file.name.toLowerCase().split(".").pop();

  return ["application/pdf", "image/jpeg", "image/png"].includes(file.type)
    || ["pdf", "jpg", "jpeg", "png"].includes(extension ?? "");
}
