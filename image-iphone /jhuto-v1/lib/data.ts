import { CaseRecord, Party, Person, TimelineItem } from "./types";

export const cases: CaseRecord[] = [
  {
    id:"c1", slug:"demo-river-road-procurement", demo:true,
    title:{en:"DEMO: River Road Procurement Review",ne:"DEMO: नदी सडक खरिद समीक्षा"},
    summary:{en:"Fictional case used to demonstrate how allegations, sources and legal status are separated.",ne:"आरोप, स्रोत र कानुनी अवस्था कसरी अलग राखिन्छ भन्ने देखाउन प्रयोग गरिएको काल्पनिक केस।"},
    category:{en:"Public procurement",ne:"सार्वजनिक खरिद"}, status:"COURT_CASE_PENDING", evidenceLevel:"E4", lastVerifiedAt:"2026-10-01",
    amountNpr:125000000,
    claims:[
      {id:"cl1",kind:"VERIFIED",text:{en:"The fictional tender notice and award record contain different dates.",ne:"काल्पनिक बोलपत्र सूचना र ठेक्का निर्णयमा फरक मिति देखिन्छ।"},sourceIds:["s1"],evidenceLevel:"E3"},
      {id:"cl2",kind:"ALLEGED",text:{en:"A complainant alleged the date difference affected competition.",ne:"उजुरीकर्ताले मिति फरकले प्रतिस्पर्धामा असर परेको आरोप लगाएको छ।"},sourceIds:["s2"],evidenceLevel:"E1"},
      {id:"cl3",kind:"DISPUTED",text:{en:"The fictional agency says the difference was an administrative correction.",ne:"काल्पनिक निकायले फरक प्रशासनिक सच्याइ मात्र भएको जनाएको छ।"},sourceIds:["s3"],evidenceLevel:"E2"}
    ],
    sources:[
      {id:"s1",title:{en:"DEMO tender record",ne:"DEMO बोलपत्र अभिलेख"},publisher:"Demo Public Office",url:"https://example.org/demo/tender",sourceType:"Official document (demo)",publishedAt:"2026-02-10",retrievedAt:"2026-10-01"},
      {id:"s2",title:{en:"DEMO complaint",ne:"DEMO उजुरी"},publisher:"Demo Complainant",url:"https://example.org/demo/complaint",sourceType:"Complaint (demo)",publishedAt:"2026-03-02",retrievedAt:"2026-10-01"},
      {id:"s3",title:{en:"DEMO agency response",ne:"DEMO निकायको जवाफ"},publisher:"Demo Public Office",url:"https://example.org/demo/response",sourceType:"Official response (demo)",publishedAt:"2026-03-20",retrievedAt:"2026-10-01"}
    ],
    timeline:[
      {dateAD:"2026-02-10",dateBS:"2082-10-28",text:{en:"Tender notice published (demo)",ne:"बोलपत्र सूचना प्रकाशित (demo)"},sourceIds:["s1"]},
      {dateAD:"2026-03-02",dateBS:"2082-11-18",text:{en:"Complaint filed (demo)",ne:"उजुरी दर्ता (demo)"},sourceIds:["s2"]}
    ], people:["p1"], parties:["party1"], corrections:[], rightOfReply:[{en:"Agency response is displayed alongside the allegation.",ne:"निकायको जवाफ आरोपसँगै देखाइएको छ।"}]
  },
  {
    id:"c2",slug:"demo-municipal-audit",demo:true,
    title:{en:"DEMO: Municipal Audit Finding",ne:"DEMO: नगरपालिका लेखापरीक्षण निष्कर्ष"},
    summary:{en:"Fictional audit example with no criminal conclusion.",ne:"अपराध ठहर नगर्ने काल्पनिक लेखापरीक्षण उदाहरण।"},
    category:{en:"Audit",ne:"लेखापरीक्षण"},status:"OFFICIAL_INQUIRY",evidenceLevel:"E3",lastVerifiedAt:"2026-09-22",amountNpr:8400000,
    claims:[{id:"cl4",kind:"VERIFIED",text:{en:"A demo audit note flags unsupported expenditure documents.",ne:"demo लेखापरीक्षण टिप्पणीले अपूर्ण खर्च कागजात देखाउँछ।"},sourceIds:["s4"],evidenceLevel:"E3"}],
    sources:[{id:"s4",title:{en:"DEMO annual audit note",ne:"DEMO वार्षिक लेखापरीक्षण टिप्पणी"},publisher:"Demo Audit Office",url:"https://example.org/demo/audit",sourceType:"Audit report (demo)",publishedAt:"2026-09-20",retrievedAt:"2026-09-22"}],
    timeline:[{dateAD:"2026-09-20",text:{en:"Audit note issued (demo)",ne:"लेखापरीक्षण टिप्पणी जारी (demo)"},sourceIds:["s4"]}],people:["p2"],parties:[],corrections:[],rightOfReply:[]
  },
  {
    id:"c3",slug:"demo-cleared-case",demo:true,
    title:{en:"DEMO: Case Ending in Acquittal",ne:"DEMO: सफाइमा टुंगिएको मुद्दा"},
    summary:{en:"Demonstrates why acquittals must be as visible as earlier allegations.",ne:"पहिलेको आरोपजत्तिकै सफाइ पनि स्पष्ट देखिनुपर्छ भन्ने demo।"},
    category:{en:"Court",ne:"अदालत"},status:"ACQUITTED",evidenceLevel:"E5",lastVerifiedAt:"2026-08-15",
    claims:[{id:"cl5",kind:"VERIFIED",text:{en:"The fictional court acquitted the defendant.",ne:"काल्पनिक अदालतले प्रतिवादीलाई सफाइ दिएको छ।"},sourceIds:["s5"],evidenceLevel:"E5"}],
    sources:[{id:"s5",title:{en:"DEMO judgment",ne:"DEMO फैसला"},publisher:"Demo Court",url:"https://example.org/demo/judgment",sourceType:"Court judgment (demo)",publishedAt:"2026-08-15",retrievedAt:"2026-08-15"}],
    timeline:[{dateAD:"2026-08-15",text:{en:"Acquittal judgment issued (demo)",ne:"सफाइ फैसला जारी (demo)"},sourceIds:["s5"]}],people:["p3"],parties:["party2"],corrections:[],rightOfReply:[]
  }
];

export const people: Person[] = [
  {id:"p1",slug:"arjun-namuna",demo:true,name:{en:"Arjun Namuna",ne:"अर्जुन नमुना"},role:{en:"Fictional public official",ne:"काल्पनिक सार्वजनिक पदाधिकारी"},aliases:["A. Namuna"],caseSlugs:["demo-river-road-procurement"]},
  {id:"p2",slug:"kiran-udaharan",demo:true,name:{en:"Kiran Udaharan",ne:"किरण उदाहरण"},role:{en:"Fictional municipal official",ne:"काल्पनिक नगरपालिका पदाधिकारी"},aliases:[],caseSlugs:["demo-municipal-audit"]},
  {id:"p3",slug:"maya-parikshan",demo:true,name:{en:"Maya Parikshan",ne:"माया परीक्षण"},role:{en:"Fictional former official",ne:"काल्पनिक पूर्व पदाधिकारी"},aliases:[],caseSlugs:["demo-cleared-case"]}
];

export const parties: Party[] = [
  {id:"party1",slug:"janajawabdehi-demo",demo:true,name:{en:"Public Accountability Demo Party",ne:"जनजवाफदेही नमुना दल"},description:{en:"Fictional party used only for UI testing.",ne:"UI परीक्षणका लागि मात्र प्रयोग गरिएको काल्पनिक दल।"},caseSlugs:["demo-river-road-procurement"]},
  {id:"party2",slug:"nagarik-demo",demo:true,name:{en:"Citizen Demo Party",ne:"नागरिक नमुना दल"},description:{en:"Fictional party used only for UI testing.",ne:"UI परीक्षणका लागि मात्र प्रयोग गरिएको काल्पनिक दल।"},caseSlugs:["demo-cleared-case"]}
];

export const researchTimeline: TimelineItem[] = [
  {dateAD:"1990-01-01",text:{en:"Research batch 1990–1994 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 1990–1994 — प्रमाणित स्रोत आयात बाँकी"}},
  {dateAD:"1995-01-01",text:{en:"Research batch 1995–1999 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 1995–1999 — प्रमाणित स्रोत आयात बाँकी"}},
  {dateAD:"2000-01-01",text:{en:"Research batch 2000–2004 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 2000–2004 — प्रमाणित स्रोत आयात बाँकी"}},
  {dateAD:"2005-01-01",text:{en:"Research batch 2005–2009 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 2005–2009 — प्रमाणित स्रोत आयात बाँकी"}},
  {dateAD:"2010-01-01",text:{en:"Research batch 2010–2014 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 2010–2014 — प्रमाणित स्रोत आयात बाँकी"}},
  {dateAD:"2015-01-01",text:{en:"Research batch 2015–2019 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 2015–2019 — प्रमाणित स्रोत आयात बाँकी"}},
  {dateAD:"2020-01-01",text:{en:"Research batch 2020–2026 — awaiting verified source ingestion",ne:"अनुसन्धान समूह 2020–2026 — प्रमाणित स्रोत आयात बाँकी"}}
];

export const caseBySlug=(slug:string)=>cases.find(c=>c.slug===slug);
export const personBySlug=(slug:string)=>people.find(p=>p.slug===slug);
export const partyBySlug=(slug:string)=>parties.find(p=>p.slug===slug);
