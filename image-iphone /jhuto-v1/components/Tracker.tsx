import { cases } from "@/lib/data";
import { CaseCard } from "./CaseCard";
export function Tracker({title,subtitle}:{title:string;subtitle:string}){return <main className="wrap page"><div className="pageHead"><p className="kicker">ACCOUNTABILITY TRACKER</p><h1>{title}</h1><p>{subtitle}</p></div><div className="grid">{cases.map(c=><CaseCard key={c.id} item={c}/>)}</div><p className="note">Production ingestion should come from verified official sources and preserve each record's legal status and update history.</p></main>}
