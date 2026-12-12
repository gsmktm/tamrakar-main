export type L = { en: string; ne: string };

export type LegalStatus =
  | "UNVERIFIED_SUBMISSION" | "PUBLIC_ALLEGATION" | "DOCUMENTED_CLAIM"
  | "MEDIA_REPORTED" | "OFFICIAL_INQUIRY" | "INVESTIGATION_OPEN"
  | "CIAA_CHARGE_SHEET" | "COURT_CASE_PENDING" | "TRIAL_PENDING"
  | "CONVICTED" | "ACQUITTED" | "APPEAL_PENDING" | "FINAL_JUDGMENT"
  | "CLOSED_NO_ACTION" | "CORRECTED" | "RETRACTED" | "DISPUTED";

export type EvidenceLevel = "E0" | "E1" | "E2" | "E3" | "E4" | "E5" | "E6";

export type Source = {
  id: string; title: L; publisher: string; url: string; sourceType: string;
  publishedAt: string; retrievedAt: string; page?: string; archivedUrl?: string;
};

export type Claim = {
  id: string; text: L; kind: "VERIFIED" | "ALLEGED" | "DISPUTED";
  sourceIds: string[]; evidenceLevel: EvidenceLevel;
};

export type TimelineItem = { dateAD: string; dateBS?: string; text: L; sourceIds?: string[] };

export type CaseRecord = {
  id: string; slug: string; demo: true; title: L; summary: L; category: L;
  status: LegalStatus; evidenceLevel: EvidenceLevel; lastVerifiedAt: string;
  amountNpr?: number; claims: Claim[]; sources: Source[]; timeline: TimelineItem[];
  people: string[]; parties: string[]; corrections: L[]; rightOfReply: L[];
};

export type Person = { id: string; slug: string; demo: true; name: L; role: L; aliases: string[]; caseSlugs: string[] };
export type Party = { id: string; slug: string; demo: true; name: L; description: L; caseSlugs: string[] };
