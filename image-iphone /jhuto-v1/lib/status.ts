import { LegalStatus } from "./types";

export const statusLabels: Record<LegalStatus, { en: string; ne: string; tone: string }> = {
  UNVERIFIED_SUBMISSION:{en:"Unverified submission",ne:"अप्रमाणित पेशकश",tone:"neutral"},
  PUBLIC_ALLEGATION:{en:"Public allegation",ne:"सार्वजनिक आरोप",tone:"warn"},
  DOCUMENTED_CLAIM:{en:"Documented claim",ne:"दस्तावेजयुक्त दाबी",tone:"process"},
  MEDIA_REPORTED:{en:"Media reported",ne:"मिडियामा रिपोर्ट",tone:"process"},
  OFFICIAL_INQUIRY:{en:"Official inquiry",ne:"आधिकारिक छानबिन",tone:"process"},
  INVESTIGATION_OPEN:{en:"Investigation open",ne:"अनुसन्धान जारी",tone:"process"},
  CIAA_CHARGE_SHEET:{en:"Charge sheet filed",ne:"आरोपपत्र दायर",tone:"legal"},
  COURT_CASE_PENDING:{en:"Court case pending",ne:"मुद्दा विचाराधीन",tone:"legal"},
  TRIAL_PENDING:{en:"Trial pending",ne:"सुनुवाइ विचाराधीन",tone:"legal"},
  CONVICTED:{en:"Convicted",ne:"दोषी ठहर",tone:"adverse"},
  ACQUITTED:{en:"Acquitted",ne:"सफाइ",tone:"good"},
  APPEAL_PENDING:{en:"Appeal pending",ne:"पुनरावेदन विचाराधीन",tone:"legal"},
  FINAL_JUDGMENT:{en:"Final judgment",ne:"अन्तिम फैसला",tone:"good"},
  CLOSED_NO_ACTION:{en:"Closed / no action",ne:"बन्द / कारबाही नभएको",tone:"good"},
  CORRECTED:{en:"Corrected",ne:"सच्याइएको",tone:"correct"},
  RETRACTED:{en:"Retracted",ne:"फिर्ता लिइएको",tone:"good"},
  DISPUTED:{en:"Disputed",ne:"विवादित",tone:"warn"}
};
