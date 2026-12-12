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


function elementText(file, marker) {
  const source=fs.readFileSync(file,'utf8'), ast=ts.createSourceFile(file,source,99,true,4);
  let result;
  function visit(node){if(ts.isJsxElement(node)&&node.openingElement.getText(ast).includes(marker))result=node.getText(ast);ts.forEachChild(node,visit)}visit(ast);
  if(!result)throw new Error(marker);return result;
}
const marketplaceSearch = elementText('src/pages/marketplace/MarketplaceBrowse.tsx','className="max-w-3xl mx-auto"');
replaceHero('src/pages/marketplace/MarketplaceBrowse.tsx', 'relative overflow-hidden bg-slate-950 dark:bg-slate-950 border-b', `<PageIntro title="Find it here. Make it yours." eyebrow="BUY & SELL MARKETPLACE" description="Explore store and community listings. Check the seller, condition, and availability before arranging a purchase." breadcrumbs={[{ label: "Marketplace" }]} image="/marketplace/shop-mobile.webp"><div className="mt-6">${marketplaceSearch}</div></PageIntro>`);
replaceHero('src/pages/MobileCategoryPage.tsx', 'relative isolate overflow-hidden bg-slate-950 text-white', `<PageIntro title="Compare smarter. Choose with confidence." eyebrow="MOBILE PRICE & MODEL GUIDE" description="Explore listed Nepal prices, compare specifications, and discover store offers for the model you want." breadcrumbs={[{ label: "Mobile phones" }]} image="/marketplace/hero.webp" actions={canManageCatalog ? <Button asChild><Link to="/staffadmin/mobile-master">Manage catalog</Link></Button> : undefined} />`);
replaceHero('src/pages/ValuationEstimator.tsx', 'bg-primary text-primary-foreground py-16', `<PageIntro title="What could your device be worth?" eyebrow="DEVICE VALUATION" description="Get an indicative estimate based on your model and condition. A store confirms the final offer after inspection." breadcrumbs={[{ label: "Services", to: "/services" }, { label: "Valuation" }]} image="/marketplace/exchange.webp" />`);
replaceHero('src/pages/BrandProducts.tsx', 'py-8 bg-gradient-to-br', `<PageIntro title={brandData?.name || brand || "Brand catalog"} eyebrow="EXPLORE THE BRAND" description={brandData?.description || "Explore published models, specifications, and prices."} breadcrumbs={[{ label: "Brands", to: "/brands" }, { label: brandData?.name || brand || "Products" }]} />`);
const billing = elementText('src/pages/StorePricing.tsx','aria-label="Billing period"');
replaceHero('src/pages/StorePricing.tsx', 'border-b bg-gradient-to-b from-primary/10', `<PageIntro title="Bring your store to more customers." eyebrow="STORE MEMBERSHIPS" description="Compare plans and choose the features your business needs. Review the current price and included services before applying." breadcrumbs={[{ label: "Stores", to: "/stores" }, { label: "Memberships" }]}><div className="text-foreground">${billing}</div></PageIntro>`);
