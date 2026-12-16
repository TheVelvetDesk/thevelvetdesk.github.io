// Which marks count toward quantities and totals.
// A match below STRONG is only a possible match: it shows in orange and stays out of
// every total, workbook and marked PDF until the user counts it (m.ok) or removes it.
export const STRONG=.87;
export const pending=m=>m.score<STRONG&&!m.ok;
export const counted=groups=>groups.map(g=>({...g,marks:g.marks.filter(m=>!pending(m))}));
export const pendingCount=groups=>groups.reduce((n,g)=>n+g.marks.filter(pending).length,0);
export const possible=n=>n+' possible '+(n===1?'match':'matches');
