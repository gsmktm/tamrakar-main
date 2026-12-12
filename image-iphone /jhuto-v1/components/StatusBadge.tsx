import { LegalStatus, EvidenceLevel } from "@/lib/types";
import { statusLabels } from "@/lib/status";
export function StatusBadge({status}:{status:LegalStatus}){const s=statusLabels[status];return <span className={`badge ${s.tone}`}>{s.ne}</span>}
export function EvidenceBadge({level}:{level:EvidenceLevel}){return <span className="badge evidence">{level} प्रमाण स्तर</span>}
