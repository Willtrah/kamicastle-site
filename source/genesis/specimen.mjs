import ts from 'typescript';

// Projection d’un sous-ensemble statique du dessin. Les expressions TSX ne sont jamais évaluées.
const balises = new Set(['svg','g','path','rect','circle','ellipse','line','polygon','polyline']);
const attributs = new Set(['className','viewBox','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','d','points','fill','stroke','strokeWidth','opacity','transform']);
const echapper = t => t.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function calque(source) {
  const f=ts.createSourceFile('ChateauPapier.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const fonction=f.statements.find(n=>ts.isFunctionDeclaration(n) && n.name?.text==='ChateauPapier');
  let svg;
  function chercher(n) {
    if (svg || ts.isJsxExpression(n)) return;
    if (ts.isJsxElement(n) && n.openingElement.tagName.getText(f)==='svg') { svg=n;return; }
    ts.forEachChild(n,chercher);
  }
  if (fonction?.body) chercher(fonction.body);
  if (!svg) throw Error('Aucun SVG statique disponible.');
  function dessiner(n) {
    if (!ts.isJsxElement(n) && !ts.isJsxSelfClosingElement(n)) return '';
    const el=ts.isJsxElement(n)?n.openingElement:n, nom=el.tagName.getText(f);
    if (!balises.has(nom)) return '';
    const attrs=[];
    for (const a of el.attributes.properties) {
      if (!ts.isJsxAttribute(a) || !a.initializer || !ts.isStringLiteral(a.initializer)) continue;
      const cle=a.name.getText(f),v=a.initializer.text;
      if (!attributs.has(cle) || /url\s*\(|[<>]/i.test(v)) continue;
      attrs.push((cle==='className'?'class':cle==='strokeWidth'?'stroke-width':cle)+'="'+echapper(v)+'"');
    }
    const dedans=ts.isJsxElement(n)?n.children.map(dessiner).join(''):'';
    return '<'+nom+' '+attrs.join(' ')+'>'+dedans+'</'+nom+'>';
  }
  return dessiner(svg);
}
