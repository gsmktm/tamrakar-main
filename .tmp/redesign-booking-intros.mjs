import ts from 'typescript';
import fs from 'node:fs';

function replaceHero(file, marker, jsx) {
  let source = fs.readFileSync(file, 'utf8');
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const nodes = [];
  function visit(node) {
    if (ts.isJsxElement(node) && node.openingElement.getText(ast).includes(marker)) nodes.push(node);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  if (nodes.length !== 1) throw new Error(`${file}: expected one ${marker}, found ${nodes.length}`);
  const node = nodes[0];
  source = source.slice(0, node.getStart(ast)) + jsx + source.slice(node.end);
  if (!source.includes('import { PageIntro }')) source = 'import { PageIntro } from "@/components/marketplace/PageIntro";\n' + source;
  fs.writeFileSync(file, source);
}


replaceHero('src/pages/PreBook.tsx', 'className="market-page-intro"', `<PageIntro title="Your next device starts here." eyebrow="BE READY FOR WHAT’S NEXT" description="Tell us your preferred model and variant. Our team can help you check availability and pre-booking options." breadcrumbs={[{ label: "Pre-book" }]} image="/marketplace/prebook.webp" />`);
replaceHero('src/pages/MarketplaceDeals.tsx', 'className="market-page-intro"', `<PageIntro title="Discover your next great find." eyebrow="OFFERS FROM THE MARKETPLACE" description="Explore published offers, then confirm the terms and availability with the store." breadcrumbs={[{ label: "Deals" }]} image="/marketplace/hero.webp" />`);
