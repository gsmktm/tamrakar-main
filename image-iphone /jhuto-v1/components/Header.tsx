import Link from "next/link";

const links = [
  ["/cases","केस"],["/people","व्यक्ति"],["/parties","दल"],["/timeline","इतिहास"],
  ["/court","अदालत"],["/ciaa","अख्तियार"],["/audit","लेखापरीक्षण"],["/procurement","खरिद"],
  ["/documents","दस्तावेज"],["/submit","प्रमाण पठाउनुहोस्"],["/admin","Newsroom"]
];
export function Header(){return <header className="header"><div className="wrap headerInner"><Link href="/" className="brand">JHUTO<span>.COM</span></Link><nav>{links.map(([h,l])=><Link key={h} href={h}>{l}</Link>)}</nav></div></header>}
