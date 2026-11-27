// Sheet 01, the schematic (web/js/03-schematic.js), in React: data sources, the
// deployments that read them grouped by business unit, and the models they call.
// Hover traces a lineage; the atlas's own applyFocus lights it, as in the original.
import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { useAA, type Any } from './ui';

export function Glyph({ type, x, y }: { type: string; x: number; y: number }) {
  const g = { fill: 'none', stroke: 'var(--g2)', strokeWidth: 1 } as const;
  if (type === 'Datastore') return <path {...g} d={`M${x + 9} ${y + 10}v16M${x + 9} ${y + 10}a5 2 0 0 0 10 0a5 2 0 0 0 -10 0M${x + 19} ${y + 10}v16a5 2 0 0 1 -10 0`} />;
  if (type === 'Device') return <><rect {...g} x={x + 10} y={y + 8} width={9} height={18} rx={1.5} /><path {...g} d={`M${x + 13} ${y + 23}h3`} /></>;
  if (type === 'User input') return <><circle {...g} cx={x + 14} cy={y + 12} r={3.5} /><path {...g} d={`M${x + 7.5} ${y + 26}c0-5 3-8 6.5-8s6.5 3 6.5 8`} /></>;
  if (type === 'External feed') return <><rect {...g} x={x + 12} y={y + 9} width={9} height={16} /><path {...g} d={`M${x + 6} ${y + 17}h10m-3-3l3 3l-3 3`} /></>;
  return <><rect {...g} x={x + 8} y={y + 9} width={13} height={16} /><path {...g} d={`M${x + 8} ${y + 13}h13M${x + 11} ${y + 17}h7M${x + 11} ${y + 20}h5`} /></>;
}

const COLLAPSE_AT = 60;

/** the original RENDER.schematic's layout, without the drawing */
export function schematicLayout(A: Any, hostW: number, hostH: number) {
  const { st, DB } = A;
  const deps = A.visibleDeps();
  const W = Math.max(980, hostW || 980);
  const P = 26, top = 86, cw = { s: 204, d: 268, m: 214 };
  const xS = P + 28, xM = W - P - cw.m - 26, xD = Math.round((xS + cw.s + xM) / 2 - cw.d / 2);
  const pos: Record<string, Any> = {}, groups: Any[] = [], nodeH = { s: 36, d: 42, m: 46 }, nodeOf: Record<string, string> = {};
  let y = top, anyCollapsed = false;
  const collapsed = (bu: string, list: Any[], total: number) => {
    if (st.units && Object.prototype.hasOwnProperty.call(st.units, bu)) return st.units[bu];
    if (total <= COLLAPSE_AT) return false;
    return !(st.sel && list.some((d: Any) => d.id === st.sel));
  };
  DB.businessUnits.concat(['(Unassigned unit)']).forEach((bu: string) => {
    const list = deps.filter((d: Any) => bu === '(Unassigned unit)' ? DB.businessUnits.indexOf(d.bu) < 0 : d.bu === bu);
    if (!list.length) return;
    const g: Any = { bu, y0: y, n: list.length, list, collapsed: collapsed(bu, list, deps.length) }; y += 17;
    if (g.collapsed) { anyCollapsed = true; const u = 'U:' + bu; pos[u] = { x: xD, y, w: cw.d, h: nodeH.d }; list.forEach((d: Any) => { nodeOf[d.id] = u; }); y += nodeH.d + 8; }
    else list.forEach((d: Any) => { nodeOf[d.id] = d.id; pos[d.id] = { x: xD, y, w: cw.d, h: nodeH.d }; y += nodeH.d + 8; });
    g.y1 = y - 8; groups.push(g); y += 14;
  });
  A.SCH_MAP = nodeOf;
  const uniq = (a: string[]) => { const o: string[] = []; a.forEach(x => { if (o.indexOf(x) < 0) o.push(x); }); return o; };
  const depBottom = y;
  const stackCol = (items: Any[], x: number, w: number, h: number, gap: number) => {
    const bary = items.map(it => { const ys = it.links.map((id: string) => pos[id].y + pos[id].h / 2); return { it, b: A.sum(ys) / ys.length }; });
    bary.sort((a, b) => a.b - b.b);
    const total = bary.length * h + (bary.length - 1) * gap, out: number[] = []; let cur = top + 17;
    bary.forEach(o => { const yy = Math.max(cur, o.b - h / 2); out.push(yy); cur = yy + h + gap; });
    const over = (cur - gap) - Math.max(depBottom - 14, top + 17 + total);
    if (over > 0) for (let i = out.length - 1; i >= 0; i--) { const lim = i === out.length - 1 ? out[i] - over : Math.min(out[i], out[i + 1] - h - gap); out[i] = Math.max(top + 17, lim); }
    bary.forEach((o, i) => { pos[o.it.id] = { x, y: out[i], w, h }; });
  };
  let sUsed: Any[] = [], mUsed: Any[] = [];
  DB.sources.forEach((s: Any) => { const l = uniq(deps.filter((d: Any) => d.sources.indexOf(s.id) >= 0).map((d: Any) => nodeOf[d.id])); if (l.length) sUsed.push({ id: s.id, links: l }); });
  DB.models.forEach((m: Any) => { const l = uniq(deps.filter((d: Any) => d.models.indexOf(m.id) >= 0).map((d: Any) => nodeOf[d.id])); if (l.length) mUsed.push({ id: m.id, links: l }); });
  stackCol(sUsed, xS, cw.s, nodeH.s, 10); stackCol(mUsed, xM, cw.m, nodeH.m, 10);
  // entries no deployment uses yet sit at the foot of their column, so new additions show at once
  const sFree = DB.sources.filter((s: Any) => !DB.deployments.some((d: Any) => d.sources.indexOf(s.id) >= 0));
  const mFree = DB.models.filter((m: Any) => !DB.deployments.some((d: Any) => d.models.indexOf(m.id) >= 0));
  const freeLab: Any[] = [];
  const stackFree = (list: Any[], x: number, w: number, h: number, gap: number, ids: string[]) => {
    if (!list.length) return;
    let y0 = top + 17; ids.forEach(id => { if (pos[id]) y0 = Math.max(y0, pos[id].y + pos[id].h); });
    y0 += ids.length ? 34 : 20;
    freeLab.push({ x, y: y0 - 10, w, n: list.length });
    list.forEach((o, i) => { pos[o.id] = { x, y: y0 + i * (h + gap), w, h, free: true }; });
  };
  stackFree(sFree, xS, cw.s, nodeH.s, 10, sUsed.map(o => o.id));
  stackFree(mFree, xM, cw.m, nodeH.m, 10, mUsed.map(o => o.id));
  sUsed = sUsed.concat(sFree.map((s: Any) => ({ id: s.id, links: [] })));
  mUsed = mUsed.concat(mFree.map((m: Any) => ({ id: m.id, links: [] })));
  let maxY = depBottom; Object.keys(pos).forEach(k => { maxY = Math.max(maxY, pos[k].y + pos[k].h + 14); });
  const legendH = 78, H = Math.max(maxY + legendH + 70, hostH || 600);
  const edges: Any[] = [], seenE: Record<string, 1> = {};
  deps.forEach((d: Any) => {
    const n = nodeOf[d.id];
    d.sources.forEach((s: string) => { const k = s + '>' + n; if (pos[s] && !seenE[k]) { seenE[k] = 1; edges.push({ a: s, b: n, side: 'L', deps: [d] }); } else if (seenE[k]) edges.forEach(e => { if (e.a === s && e.b === n) e.deps.push(d); }); });
    d.models.forEach((m: string) => { const k = n + '>' + m; if (pos[m] && !seenE[k]) { seenE[k] = 1; edges.push({ a: n, b: m, side: 'R', deps: [d] }); } else if (seenE[k]) edges.forEach(e => { if (e.a === n && e.b === m) e.deps.push(d); }); });
  });
  const ports: Record<string, Any[]> = {};
  const addPort = (node: string, side: string, other: string, e: Any) => { const k = node + '|' + side; (ports[k] = ports[k] || []).push({ o: other, e }); };
  edges.forEach(e => { addPort(e.a, 'out', e.b, e); addPort(e.b, 'in', e.a, e); });
  Object.keys(ports).forEach(k => {
    const parts = k.split('|'), n = pos[parts[0]], list = ports[k];
    list.sort((p, q) => (pos[p.o].y + pos[p.o].h / 2) - (pos[q.o].y + pos[q.o].h / 2));
    list.forEach((p, i) => { const yy = n.y + n.h * (i + 1) / (list.length + 1); if (parts[1] === 'out') { p.e.x1 = n.x + n.w; p.e.y1 = yy; } else { p.e.x2 = n.x; p.e.y2 = yy; } });
  });
  return { W, H, P, top, cw, xS, xM, xD, pos, groups, deps, nodeOf, sUsed, mUsed, freeLab, edges, anyCollapsed, legendH };
}

export function SchematicSVG({ hostW, hostH, layout }: { hostW: number; hostH: number; layout?: ReturnType<typeof schematicLayout> }) {
  const { A, st, select, redraw, print } = useAA();
  const { DB } = A;
  const L = layout ?? schematicLayout(A, hostW, hostH);
  const { W, H, P, top, cw, xS, xM, xD, pos, groups, deps, nodeOf, sUsed, mUsed, freeLab, edges, anyCollapsed, legendH } = L;
  const svg = useRef<SVGSVGElement>(null);
  // the atlas lights the lineage itself, on the drawn SVG, after every draw
  useEffect(() => { if (!print && svg.current) A.applyFocus(); });
  const zones: ReactNode[] = [];
  const nz = Math.max(4, Math.round(W / 220)), letters = 'ABCDEFGHJK';
  for (let i = 0; i < nz; i++) {
    const zx = 10 + (W - 20) * (i + .5) / nz;
    zones.push(<Fragment key={'zx' + i}><text className="zone" x={zx} y={P - 9} textAnchor="middle">{i + 1}</text><text className="zone" x={zx} y={H - P + 16} textAnchor="middle">{i + 1}</text></Fragment>);
    if (i > 0) { const tx = 10 + (W - 20) * i / nz; zones.push(<Fragment key={'tx' + i}><line x1={tx} y1={10} x2={tx} y2={P - 6} stroke="var(--rule)" /><line x1={tx} y1={H - P + 6} x2={tx} y2={H - 10} stroke="var(--rule)" /></Fragment>); }
  }
  const nzy = Math.max(3, Math.round(H / 240));
  for (let j = 0; j < nzy; j++) {
    const zy = 10 + (H - 20) * (j + .5) / nzy, ch = letters[j % letters.length];
    zones.push(<Fragment key={'zy' + j}><text className="zone" x={P - 12} y={zy + 3} textAnchor="middle">{ch}</text><text className="zone" x={W - P + 12} y={zy + 3} textAnchor="middle">{ch}</text></Fragment>);
    if (j > 0) { const ty = 10 + (H - 20) * j / nzy; zones.push(<Fragment key={'ty' + j}><line x1={10} y1={ty} x2={P - 6} y2={ty} stroke="var(--rule)" /><line x1={W - P + 6} y1={ty} x2={W - 10} y2={ty} stroke="var(--rule)" /></Fragment>); }
  }
  const head = (x: number, w: number, k: string, label: string, n: number) => <Fragment key={k}><text className="colhead" x={x} y={top - 22}><tspan className="k">{k}</tspan>{'  ' + label + '  (' + n + ')'}</text><line className="colrule" x1={x} y1={top - 15} x2={x + w} y2={top - 15} /></Fragment>;
  const toggleUnit = (bu: string, g: Any) => { st.units = st.units || {}; st.units[bu] = !(g && g.collapsed); redraw(); };
  const allUnits = (open: boolean) => { st.units = {}; groups.forEach((g: Any) => { st.units[g.bu] = !open; }); redraw(); };
  const pick = (id: string) => (e: React.MouseEvent) => { e.stopPropagation(); st.pin = null; select(id); };
  const over = (e: React.MouseEvent) => { if (print) return; const n = (e.target as Element).closest('.node'); const id = n ? n.getAttribute('data-node') : null; if (id !== st.hover) { st.hover = id; A.applyFocus(); } };
  const leave = () => { if (print) return; st.hover = null; A.applyFocus(); };
  const bg = (e: React.MouseEvent) => { const t = e.target as Element; if (!t.closest('.node') && !t.closest('[data-bu]') && !t.closest('[data-unit]') && !t.closest('[data-unit-all]')) { st.pin = null; select(null); } };
  const setBu = (bu: string) => (e: React.MouseEvent) => { e.stopPropagation(); st.bu = st.bu === bu ? '' : bu; redraw(); };
  const ly = H - P - legendH - 4, lx = xS, lw = W - P - 24 - lx;
  const c1 = lx + 10, c2 = c1 + 118, c3 = c2 + 166, c4 = c3 + 178, c5 = c4 + 212;
  const m = DB.meta;
  return (
    <svg ref={svg} className="sch" id="sch" xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Schematic of AI deployments, data sources and models"
      onMouseOver={over} onMouseLeave={leave} onClick={print ? undefined : bg}>
      <defs><pattern id="g1" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="var(--grid)" strokeWidth="1" /></pattern>
        <pattern id="g2" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#g1)" /><path d="M50 0H0V50" fill="none" stroke="var(--grid2)" strokeWidth="1" /></pattern>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="var(--sheet)" /><line x1="0" y1="0" x2="0" y2="4" stroke="var(--tX)" strokeWidth="2" /></pattern></defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#g2)" />
      <rect className="sheet-border" x={10.5} y={10.5} width={W - 21} height={H - 21} /><rect className="sheet-inner" x={P - 6 + .5} y={P - 6 + .5} width={W - 2 * P + 12} height={H - 2 * P + 12} />
      {zones}
      {head(xS, cw.s, 'A', 'DATA SOURCES', sUsed.length)}{head(xD, cw.d, 'B', 'DEPLOYMENTS', deps.length)}{head(xM, cw.m, 'C', 'MODELS AND PROVIDERS', mUsed.length)}
      {freeLab.map((l: Any, i: number) => <Fragment key={'f' + i}><text className="colhead free" x={l.x} y={l.y}>NOT YET LINKED  ({l.n})</text><line className="freerule" x1={l.x} y1={l.y + 4} x2={l.x + l.w} y2={l.y + 4} /></Fragment>)}
      <text className="zone" x={(xS + cw.s + xD) / 2} y={top - 22} textAnchor="middle">DATA FLOW →</text><text className="zone" x={(xD + cw.d + xM) / 2} y={top - 22} textAnchor="middle">INFERENCE →</text>
      {edges.map((e: Any, i: number) => {
        let cls = 'edge';
        if (e.side === 'L') { const so = A.src(e.a); cls += ' s-' + (so ? so.classification : 'Internal'); }
        else { const mo = A.mdl(e.b), si = Math.max(...e.deps.map(A.sensIdx)); cls += ' s-' + A.SENS[si]; if (mo && mo.external && mo.trainsOnData !== 'No') cls += ' risk'; }
        const dx = Math.max(30, (e.x2 - e.x1) * .5);
        return <path key={i} className={cls} data-e={e.a + '>' + e.b} d={`M${e.x1} ${e.y1}C${e.x1 + dx} ${e.y1} ${e.x2 - dx} ${e.y2} ${e.x2} ${e.y2}`} />;
      })}
      {groups.map((g: Any) => {
        const gx = xD - 14;
        return (
          <g className="grp" key={'g' + g.bu}>
            <text className="utog" x={xD + cw.d} y={g.y0 + 10} textAnchor="end" data-unit={g.bu} data-tip={g.collapsed ? "Show this unit's deployments" : 'Collapse this unit to one node'} onClick={print ? undefined : e => { e.stopPropagation(); toggleUnit(g.bu, g); }}>{g.collapsed ? '[+] OPEN' : '[−] CLOSE'}</text>
            <text x={xD} y={g.y0 + 10} data-bu={g.bu} data-tip={A.esc('Filter to ' + A.esc(g.bu))} onClick={print ? undefined : setBu(g.bu)}>{g.bu.toUpperCase() + ' · ' + g.n}</text>
            <line x1={gx} y1={g.y0 + 16} x2={gx} y2={g.y1} /><line x1={gx} y1={g.y0 + 16} x2={gx + 6} y2={g.y0 + 16} /><line x1={gx} y1={g.y1} x2={gx + 6} y2={g.y1} />
          </g>);
      })}
      {sUsed.map((o: Any) => {
        const so = A.src(o.id), q = pos[o.id];
        const cl = so.classification || 'Internal', ab = ({ Public: 'PUB', Internal: 'INT', Confidential: 'CONF', Regulated: 'REG' } as Record<string, string>)[cl] || 'INT', ct = (so.categories || []).join(' ');
        return (
          <g key={so.id} className={'node src' + (q.free ? ' free' : '')} data-node={so.id} data-sel={so.id} data-tip={A.esc('<b>' + A.esc(so.id + ' ' + so.name) + '</b><br>' + A.esc(so.type + ' · ' + so.system))} onClick={print ? undefined : pick(so.id)}>
            <rect className="nb" x={q.x} y={q.y} width={q.w} height={q.h} /><Glyph type={so.type} x={q.x} y={q.y} />
            <text className="nid" x={q.x + 27} y={q.y + 13}>{so.id + '  ' + String(so.type || '').toUpperCase()}</text>
            <text className="nname" x={q.x + 27} y={q.y + 27}>{A.trunc(so.name, Math.floor((q.w - 27 - 12 - ct.length * 5.2) / 6.1))}</text>
            <rect className="tagbox" x={q.x + q.w - 36} y={q.y + 5} width={31} height={12} /><text className="tag" x={q.x + q.w - 20.5} y={q.y + 14} textAnchor="middle" style={cl === 'Regulated' ? { fill: 'var(--g2)', fontWeight: 600 } : undefined}>{ab}</text>
            <text className="nsub" x={q.x + q.w - 6} y={q.y + 28} textAnchor="end">{ct}</text>
          </g>);
      })}
      {groups.filter((g: Any) => g.collapsed).map((g: Any) => {
        const u = 'U:' + g.bu, q = pos[u], fs = g.list.map(A.F), act = fs.filter((f: Any) => f.active);
        const hi = g.list.filter((d: Any) => d.tier === 'U' || d.tier === 'H').length, ap = fs.filter((f: Any) => f.aboveAppetite).length, gp = fs.reduce((a: number, f: Any) => a + f.gapCount, 0);
        const tiers = A.TIER_ORDER.map((t: string) => [t, g.list.filter((d: Any) => d.tier === t).length]).filter((x: Any) => x[1]);
        let bx = q.x + 1; const bw = q.w - 2;
        return (
          <g key={u} className="node unit" data-node={u} data-unit={g.bu} data-tip={A.esc('<b>' + A.esc(g.bu) + '</b><br>' + g.list.length + ' deployments, ' + act.length + ' active<br>' + hi + ' high or prohibited · ' + ap + ' above appetite · ' + gp + ' control gaps<br>Click to open')}
            onClick={print ? undefined : e => { e.stopPropagation(); toggleUnit(g.bu, g); }}>
            <rect className="nb" x={q.x} y={q.y} width={q.w} height={q.h} style={{ strokeDasharray: '4 2' }} />
            {tiers.map((x: Any) => { const w = bw * x[1] / g.list.length, r = <rect key={x[0]} x={bx} y={q.y + q.h - 5} width={w} height={4} fill={x[0] === 'X' ? 'url(#hatch)' : 'var(--t' + x[0] + ')'} />; bx += w; return r; })}
            <text className="nid" x={q.x + 8} y={q.y + 15}>{'UNIT  ' + g.list.length + ' DEPLOYMENTS  ·  ' + act.length + ' ACTIVE'}</text>
            <text className="nname" x={q.x + 8} y={q.y + 31}>{A.trunc(g.bu, 30)}</text>
            {gp ? <text className="gap" x={q.x + q.w - 7} y={q.y + 15} textAnchor="end">{gp + ' GAP' + (gp > 1 ? 'S' : '')}</text> : null}
            {ap ? <text className="nid gapt" x={q.x + q.w - 7} y={q.y + 31} textAnchor="end">{ap + ' OVER APPETITE'}</text> : null}
          </g>);
      })}
      {deps.filter((d: Any) => nodeOf[d.id] === d.id).map((d: Any) => {
        const q = pos[d.id], f = A.F(d), S = A.STATUS[d.status] || { g: '?', name: d.status }, ts = A.topSev(f.findings);
        const tf = d.tier === 'X' ? 'url(#hatch)' : 'var(--t' + d.tier + ')';
        return (
          <g key={d.id} className="node dep" data-node={d.id} data-sel={d.id} onClick={print ? undefined : pick(d.id)}>
            <rect className="nb" x={q.x} y={q.y} width={q.w} height={q.h} />
            <rect x={q.x + .5} y={q.y + .5} width={18} height={q.h - 1} fill={tf} />
            <text className="tierL" x={q.x + 9.5} y={q.y + q.h / 2 + 3.5} textAnchor="middle" style={d.tier === 'X' ? { fill: 'var(--ink)' } : undefined}>{d.tier === 'X' ? '?' : d.tier}</text>
            <text className="nid" x={q.x + 26} y={q.y + 15}>{d.id + '  ' + S.g + ' ' + S.name.toUpperCase()}</text>
            <text className="nname" x={q.x + 26} y={q.y + 31}>{A.trunc(d.name, Math.floor((q.w - 26 - (f.findingsCount ? 66 : 40)) / 6.1))}</text>
            {f.gapCount ? <text className="gap" x={q.x + q.w - 7} y={q.y + 15} textAnchor="end">{f.gapCount + ' GAP' + (f.gapCount > 1 ? 'S' : '')}</text>
              : f.active ? <text className="ok" x={q.x + q.w - 7} y={q.y + 15} textAnchor="end">✓ CTRL</text> : <text className="nid" x={q.x + q.w - 7} y={q.y + 15} textAnchor="end">INACTIVE</text>}
            {f.active ? <text className={'nid' + (f.aboveAppetite ? ' gapt' : '')} x={q.x + q.w - (f.findingsCount ? 36 : 7)} y={q.y + 31} textAnchor="end">{'R' + f.residual}</text> : null}
            {f.findingsCount ? <text className={'fsev fsev-' + ts} x={q.x + q.w - 7} y={q.y + 31} textAnchor="end">{'⚠ ' + f.findingsCount}</text> : null}
          </g>);
      })}
      {mUsed.map((o: Any) => {
        const mo = A.mdl(o.id), q = pos[o.id], c = 7;
        return (
          <g key={mo.id} className={'node mdl' + (q.free ? ' free' : '')} data-node={mo.id} data-sel={mo.id} onClick={print ? undefined : pick(mo.id)}>
            <path className="nb" d={`M${q.x} ${q.y}H${q.x + q.w - c}L${q.x + q.w} ${q.y + c}V${q.y + q.h}H${q.x + c}L${q.x} ${q.y + q.h - c}Z`} />
            <text className="nid" x={q.x + 10} y={q.y + 13}>{mo.id + '  ' + String(mo.kind || '').toUpperCase()}</text>
            <text className="nname" x={q.x + 10} y={q.y + 27}>{A.trunc(mo.name, Math.floor((q.w - 20) / 6.1))}</text>
            <text className="nsub" x={q.x + 10} y={q.y + 40}>{A.trunc(mo.provider + ' · ' + mo.jurisdiction, Math.floor((q.w - 56) / 5.2))}</text>
            <rect className="tagbox" x={q.x + q.w - 36} y={q.y + q.h - 17} width={29} height={12} /><text className="tag" x={q.x + q.w - 21.5} y={q.y + q.h - 8} textAnchor="middle" style={mo.external ? undefined : { fill: 'var(--g2)', fontWeight: 600 }}>{mo.external ? 'EXT' : 'INT'}</text>
          </g>);
      })}
      {edges.map((e: Any, i: number) => <Fragment key={'p' + i}><circle className="port" data-e={e.a + '>' + e.b} cx={e.x1} cy={e.y1} r={1.8} /><circle className="port" data-e={e.a + '>' + e.b} cx={e.x2} cy={e.y2} r={1.8} /></Fragment>)}
      {anyCollapsed ? <text className="figcap t" x={xD + cw.d / 2} y={top - 4} textAnchor="middle">{deps.length > COLLAPSE_AT ? 'Units start closed above ' + COLLAPSE_AT + ' deployments.  ' : ''}
        <tspan className="utog" data-unit-all="open" onClick={print ? undefined : e => { e.stopPropagation(); allUnits(true); }}>OPEN ALL</tspan>{'  ·  '}<tspan className="utog" data-unit-all="close" onClick={print ? undefined : e => { e.stopPropagation(); allUnits(false); }}>CLOSE ALL</tspan></text>
        : groups.length > 1 && deps.length > COLLAPSE_AT / 3 ? <text className="figcap t" x={xD + cw.d / 2} y={top - 4} textAnchor="middle"><tspan className="utog" data-unit-all="close" onClick={print ? undefined : e => { e.stopPropagation(); allUnits(false); }}>CLOSE ALL UNITS</tspan></text> : null}
      {!deps.length ? <text className="figcap t" x={W / 2} y={top + 60} textAnchor="middle">No deployments match the current filter.</text> : null}
      <g className="legend"><rect className="box" x={lx} y={ly} width={lw} height={legendH} />
        <text className="lh" x={c1} y={ly + 14}>RISK TIER</text>
        {A.TIER_ORDER.map((t: string, i: number) => { const yy = ly + 22 + i * 10.5; return <Fragment key={t}><rect x={c1} y={yy} width={8} height={8} fill={t === 'X' ? 'url(#hatch)' : 'var(--t' + t + ')'} stroke={t === 'X' ? 'var(--tX)' : 'none'} /><text x={c1 + 13} y={yy + 7.5}>{t + ' ' + A.TIERS[t].name}</text></Fragment>; })}
        <text className="lh" x={c2} y={ly + 14}>STATUS</text>
        {Object.keys(A.STATUS).map((k, i) => { const col = i < 3 ? 0 : 1, row = i % 3; return <text key={k} x={c2 + col * 76} y={ly + 30 + row * 13}>{A.STATUS[k].g + ' ' + A.STATUS[k].name}</text>; })}
        <text className="lh" x={c3} y={ly + 14}>FLOWS</text>
        {[['edge s-Regulated', 'Regulated data'], ['edge s-Confidential', 'Confidential data'], ['edge s-Internal', 'Internal or public'], ['edge risk', 'Provider may train on it']].map((r, i) => { const yy = ly + 27 + i * 12; return <Fragment key={r[0]}><path className={r[0]} d={`M${c3} ${yy}h30`} /><text x={c3 + 37} y={yy + 3}>{r[1]}</text></Fragment>; })}
        <text className="lh" x={c4} y={ly + 14}>SOURCE TYPE</text>
        {A.SRC_TYPES.map((t: string, i: number) => { const col = i < 3 ? 0 : 1, row = i % 3, gx = c4 + col * 96, gy = ly + 18 + row * 19; return <Fragment key={t}><g transform={`translate(${gx - 6} ${gy - 7}) scale(.72)`}><Glyph type={t} x={0} y={0} /></g><text x={gx + 16} y={gy + 7}>{t}</text></Fragment>; })}
        {c5 + 200 < lx + lw ? <>
          <text className="lh" x={c5} y={ly + 14}>MARKS</text>
          <text x={c5} y={ly + 30} className="gapt">2 GAPS</text><text x={c5 + 46} y={ly + 30}>required control missing</text>
          <text x={c5} y={ly + 43}>R42</text><text x={c5 + 46} y={ly + 43}>residual risk score</text>
          <text x={c5} y={ly + 56} className="gapt">⚠ 2</text><text x={c5 + 46} y={ly + 56}>rule findings</text>
          <text x={c5} y={ly + 69}>EXT/INT</text><text x={c5 + 46} y={ly + 69}>outside or inside boundary</text></> : null}
      </g>
      <text className="figcap" x={W - P - 24} y={ly - 22} textAnchor="end">{'FIG. 1.1 · REV. ' + m.revision + ' · ' + String(m.updated || '').toUpperCase()}</text>
      <text className="figcap t" x={W - P - 24} y={ly - 8} textAnchor="end">Lineage of AI deployments: data in, inference out</text>
    </svg>);
}

export function MapSheet({ view }: { view: React.RefObject<HTMLDivElement> }) {
  const hostW = view.current?.clientWidth || 980, hostH = view.current?.clientHeight || 600;
  return <SchematicSVG hostW={hostW} hostH={hostH} />;
}
