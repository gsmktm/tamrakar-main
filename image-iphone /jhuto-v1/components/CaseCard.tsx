import Link from "next/link";
import { CaseRecord } from "@/lib/types";
import { StatusBadge, EvidenceBadge } from "./StatusBadge";
export function CaseCard({item}:{item:CaseRecord}){return <Link className="card caseCard" href={`/cases/${item.slug}`}><div className="row"><span className="demo">DEMO</span><StatusBadge status={item.status}/><EvidenceBadge level={item.evidenceLevel}/></div><h3>{item.title.ne}</h3><p>{item.summary.ne}</p><small>अन्तिम सत्यापन: {item.lastVerifiedAt}</small></Link>}
