// Sheets 02 to 06 of the AI Deployment Atlas (web/js/04-analysis.js), in React.
import { Fragment, type ReactNode } from 'react';
import { Fig, SevTag, SheetHead, Tab, TierChip, TierLabel, Tiles, statusText, useAA, type Any } from './ui';

export const Page = ({ n, title, lede, children }: { n: string | number; title: string; lede: ReactNode; children: ReactNode }) =>
  <div className="page"><SheetHead n={String(n)} title={title} lede={lede} />{children}</div>;

/** a table row that selects a record, as the original's tr.row[data-sel] */
export function Row({ id, cls, children, onClick }: { id?: string | null; cls?: string; children: ReactNode; onClick?: () => void }) {
  const { A, st, select, print } = useAA();
  const sel = id && st.sel === id;
  return <tr className={'row' + (sel ? ' sel' : '') + (cls ? ' ' + cls : '')} data-sel={id || undefined}
    onClick={print ? undefined : onClick || (id ? () => { A.st.pin = null; select(id); } : undefined)}>{children}</tr>;
}
/** a link-styled span that selects a record */
export function L({ id, children }: { id: string; children?: ReactNode }) {
  const { A, select } = useAA();
  return <span className="lnk" data-sel={id} onClick={e => { e.stopPropagation(); A.st.pin = null; select(id); }}>{children ?? id}</span>;
}
/** chip: a deployment, with its tier, as a button */
export function Chip({ d }: { d: Any }) {
  const { A, st, select } = useAA();
  const f = A.F(d);
  const tip = '<b>' + A.esc(d.id + ' · ' + d.name) + '</b><br>' + A.esc(d.bu) + ' · ' + A.esc(statusText(A, d.status, d)) + (f.active ? '<br>Residual ' + f.residual + ' of 100' : '') + (f.gapCount ? '<br>Gaps: ' + A.esc(f.gaps.map((k: string) => A.CTL_NAME[k]).join(', ')) : '');
  return <button type="button" className={'chip' + (st.sel === d.id ? ' sel' : '')} data-sel={d.id} data-tip={tip} onClick={e => { e.stopPropagation(); A.st.pin = null; select(d.id); }}>
    <TierChip t={d.tier} /><span className="nm">{d.id.replace(/^DEP-/, '') + ' ' + d.name}</span></button>;
}
const rgba = (a: number) => a ? 'rgba(125,20,20,' + a.toFixed(3) + ')' : 'transparent';

/* sheet 02: matrix */
export function MatrixSheet() {
  const { A, st, redraw } = useAA();
  const { DB } = A;
  const deps = A.visibleDeps(), act = deps.filter(A.active), pol = DB.meta.oversightPolicy;
  const setBu = (b: string) => { st.bu = st.bu === b ? '' : b; redraw(); };
  return (
    <Page n={2} title="Classification matrix" lede="Where each deployment sits by tier, data sensitivity and oversight, and how far required controls are in place.">
      <div className="fig"><Fig n="2.1" title="Risk tier against data sensitivity" cap="Each deployment sits at its assessed tier and the highest classification among its sources. The upper right warrants the closest supervision." />
        <div className="mx"><div className="h">Tier ↓ · Data →</div>{A.SENS.map((s: string, i: number) => <div key={s} className="h"><b>{s}</b>Class {i + 1}</div>)}
          {A.TIER_ORDER.map((t: string, ti: number) => <Fragment key={t}>
            <div className="rh"><TierChip t={t} /><div><b>{A.TIERS[t].name}</b><span className="d">{A.TIERS[t].long}</span></div></div>
            {A.SENS.map((sn: string, si: number) => {
              const list = deps.filter((d: Any) => d.tier === t && A.sensIdx(d) === si);
              const sev = (t === 'X' ? 2 : (3 - Math.min(ti, 3))) + si, a = list.length ? (.015 + sev * .012) : 0;
              return <div key={sn} className="cell" style={{ background: rgba(a) }}>{list.map((d: Any) => <Chip key={d.id} d={d} />)}{list.length ? <span className="n">{list.length}</span> : null}</div>;
            })}</Fragment>)}
        </div><div className="axis-note"><span>Lower sensitivity</span><span>Higher sensitivity</span></div></div>
      <div className="fig"><Fig n="2.2" title="Oversight against tier" cap="Columns run from least to most autonomous. Hatched cells fall outside the oversight policy for that tier (App. A, meta.oversightPolicy); anything in them raises rule R-04." />
        <div className="mx ov"><div className="h">Tier ↓ · Autonomy →</div>{A.OVERSIGHT.map((o: string, i: number) => <div key={o} className="h"><b>{o}</b>Level {i + 1}</div>)}
          {A.TIER_ORDER.map((t: string) => <Fragment key={t}>
            <div className="rh"><TierChip t={t} /><div><b>{A.TIERS[t].name}</b><span className="d">{Array.isArray(pol[t]) ? (pol[t].length ? 'Allowed: ' + A.plural(pol[t].length, 'level') : 'Nothing allowed') : 'Not evaluated'}</span></div></div>
            {A.OVERSIGHT.map((o: string) => {
              const list = deps.filter((d: Any) => d.tier === t && d.oversight === o), out = Array.isArray(pol[t]) && pol[t].indexOf(o) < 0;
              return <div key={o} className={'cell' + (out ? ' out' : '')} data-tip={out ? 'Outside policy for tier ' + t : undefined}>{list.map((d: Any) => <Chip key={d.id} d={d} />)}{list.length ? <span className="n">{list.length}</span> : null}</div>;
            })}</Fragment>)}
        </div><div className="axis-note"><span>Less autonomous</span><span>More autonomous</span></div></div>
      <div className="fig"><Fig n="2.3" title="Control coverage where required" cap="For active deployments in view: those with each control in place out of those the policy requires it of." />
        <div className="cov">{A.CONTROLS.map((c: Any) => {
          const req = act.filter((d: Any) => A.required(d).indexOf(c[0]) >= 0), miss = req.filter((d: Any) => !A.on(d, c[0]));
          const pct = req.length ? Math.round(100 * (req.length - miss.length) / req.length) : null;
          const tp = '<b>' + A.esc(c[1]) + '</b><br>' + (miss.length ? 'Missing: ' + miss.map((d: Any) => A.esc(d.id + ' ' + d.name)).join('<br>') : 'No gaps');
          return <Fragment key={c[0]}><div className="lab" data-tip={tp}>{c[1]}</div><div data-tip={tp}><div className="trk"><div className="fil" style={{ width: (pct || 0) + '%' }} /></div></div>
            <div className={'val' + (pct !== null && pct < 100 ? ' bad' : '')}>{req.length ? (req.length - miss.length) + '/' + req.length + '  ' + pct + '%' : 'not required'}</div></Fragment>;
        })}</div></div>
      <div className="fig"><Tab n="2.4" title="Business unit by tier" cap="Counts of deployments in view." />
        <table className="t" style={{ maxWidth: 820 }}><thead><tr><th>Business unit</th>{A.TIER_ORDER.map((t: string) => <th key={t} className="r"><TierChip t={t} /></th>)}<th className="r">Total</th><th className="r">Gaps</th><th className="r">Findings</th><th className="r">Overdue</th></tr></thead>
          <tbody>{DB.businessUnits.map((b: string) => {
            const l = deps.filter((d: Any) => d.bu === b); if (!l.length) return null;
            const g = A.sum(l.map((d: Any) => A.F(d).gapCount)), fc = A.sum(l.map((d: Any) => A.F(d).findingsCount)), o = l.filter(A.overdue).length;
            return <tr key={b}><td><span className="lnk" data-bu={b} onClick={() => setBu(b)}>{b}</span></td>
              {A.TIER_ORDER.map((t: string) => { const n = l.filter((d: Any) => d.tier === t).length; return <td key={t} className={'r' + (n ? '' : ' mono-muted')}>{n || '·'}</td>; })}
              <td className="r">{l.length}</td><td className={'r' + (g ? ' bad' : '')}>{g}</td><td className={'r' + (fc ? ' bad' : '')}>{fc}</td><td className={'r' + (o ? ' bad' : '')}>{o}</td></tr>;
          })}</tbody></table></div>
    </Page>);
}

/* sheet 03: risk scores */
export function RiskSheet({ view }: { view?: React.RefObject<HTMLDivElement> }) {
  const { A, st, select, print } = useAA();
  const { DB } = A;
  const deps = A.visibleDeps(), act = deps.filter(A.active), ap = +DB.meta.appetite || 0;
  const above = act.filter((d: Any) => A.F(d).aboveAppetite);
  const avgI = act.length ? Math.round(A.sum(act.map((d: Any) => A.F(d).inherent)) / act.length) : 0, avgR = act.length ? Math.round(A.sum(act.map((d: Any) => A.F(d).residual)) / act.length) : 0;
  const W = Math.min(760, Math.max(520, (view?.current?.clientWidth || 900) - 60)), H = 430, ml = 46, mr = 18, mt = 16, mb = 44, pw = W - ml - mr, ph = H - mt - mb;
  const X = (v: number) => ml + pw * v / 100, Y = (v: number) => mt + ph * (1 - v / 100);
  const labs = act.filter((d: Any) => A.F(d).aboveAppetite).map((d: Any) => ({ id: d.id, x: X(A.F(d).inherent), y: Y(A.F(d).residual) })).sort((a: Any, b: Any) => a.x - b.x);
  const side: Record<string, string> = {};
  labs.forEach((l: Any, i: number) => { const clash = labs.some((o: Any, j: number) => j !== i && Math.abs(o.y - l.y) < 12 && o.x > l.x && o.x - l.x < 70); side[l.id] = clash ? 'L' : 'R'; });
  const grid: ReactNode[] = [];
  for (let v = 0; v <= 100; v += 20) grid.push(<Fragment key={v}><line className="gl" x1={ml} x2={ml + pw} y1={Y(v)} y2={Y(v)} /><line className="gl" y1={mt} y2={mt + ph} x1={X(v)} x2={X(v)} /><text className="ax" x={ml - 6} y={Y(v) + 3} textAnchor="end">{v}</text><text className="ax" x={X(v)} y={mt + ph + 14} textAnchor="middle">{v}</text></Fragment>);
  const ranked = deps.slice().sort((a: Any, b: Any) => { const fa = A.F(a), fb = A.F(b); return (fb.active - fa.active) || (fb.residual - fa.residual); });
  return (
    <Page n={3} title="Inherent and residual risk" lede="A transparent score from 0 to 100. Inherent risk comes from what the system is; residual risk is what is left after the controls in place.">
      <Tiles list={[['Active deployments', act.length, false], ['Above appetite', above.length, above.length > 0, 'appetite ' + ap], ['Mean inherent', avgI, false], ['Mean residual', avgR, false, act.length ? 'controls remove ' + Math.round(100 * (1 - avgR / Math.max(1, avgI))) + '%' : '']]} />
      <div className="fig"><Fig n="3.1" title="Inherent against residual risk" cap="Distance below the diagonal is what controls are doing. Points above the appetite line are labelled. Letters give the tier." />
        <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Scatter of inherent against residual risk">
          <rect x={ml} y={Y(100)} width={pw} height={Y(ap) - Y(100)} className="zone-bad" />
          {grid}
          <line className="axl" x1={ml} x2={ml + pw} y1={mt + ph} y2={mt + ph} /><line className="axl" x1={ml} x2={ml} y1={mt} y2={mt + ph} />
          <line className="diag" x1={X(0)} y1={Y(0)} x2={X(100)} y2={Y(100)} /><text className="ax" x={X(100) - 4} y={Y(100) + 12} textAnchor="end">NO MITIGATION</text>
          <line className="apl" x1={ml} x2={ml + pw} y1={Y(ap)} y2={Y(ap)} /><text className="ax apt" x={ml + 4} y={Y(ap) - 4}>APPETITE {ap}</text>
          <text className="axt" x={ml + pw / 2} y={H - 6} textAnchor="middle">INHERENT RISK</text><text className="axt" transform={`translate(11 ${mt + ph / 2}) rotate(-90)`} textAnchor="middle">RESIDUAL RISK</text>
          {act.slice().sort((a: Any, b: Any) => A.F(a).residual - A.F(b).residual).map((d: Any) => {
            const f = A.F(d), cx = X(f.inherent), cy = Y(f.residual);
            const tp = '<b>' + A.esc(d.id + ' · ' + d.name) + '</b><br>Inherent ' + f.inherent + ' · residual ' + f.residual + '<br>Controls remove ' + Math.round(f.score.mit * 100) + '%';
            return <g key={d.id} className={'pt' + (st.sel === d.id ? ' sel' : '')} data-sel={d.id} data-tip={tp} onClick={print ? undefined : () => { A.st.pin = null; select(d.id); }}>
              <circle cx={cx} cy={cy} r={14} fill="transparent" /><circle className="dot" cx={cx} cy={cy} r={8} fill={d.tier === 'X' ? 'var(--tX)' : 'var(--t' + d.tier + ')'} />
              <text className="dl" x={cx} y={cy + 3} textAnchor="middle">{d.tier === 'X' ? '?' : d.tier}</text>
              {f.aboveAppetite ? <text className="plab" x={side[d.id] === 'L' ? cx - 11 : cx + 11} y={cy + 3} textAnchor={side[d.id] === 'L' ? 'end' : undefined}>{d.id}</text> : null}</g>;
          })}
        </svg>
        <div className="legend-h">{A.TIER_ORDER.map((t: string) => <span key={t}><TierChip t={t} /> {A.TIERS[t].name}</span>)}</div></div>
      <div className="fig"><Tab n="3.2" title="Ranking by residual risk" cap="Bars show residual risk; the tick marks inherent risk. Inactive deployments are listed last without a residual score." />
        <table className="t"><thead><tr><th>ID</th><th>Deployment</th><th>Tier</th><th className="r">Inherent</th><th className="r">Controls remove</th><th className="r">Residual</th><th style={{ width: '30%' }}>Residual against inherent</th><th>Against appetite</th></tr></thead>
          <tbody>{ranked.map((d: Any) => {
            const f = A.F(d);
            return <Row key={d.id} id={d.id}><td className="mono-muted nw">{d.id}</td><td>{d.name}</td><td><TierLabel t={d.tier} d={d} /></td><td className="r">{f.inherent}</td><td className="r">{f.active ? Math.round(f.score.mit * 100) + '%' : '·'}</td>
              <td className={'r' + (f.aboveAppetite ? ' bad' : '')}>{f.active ? f.residual : 'n/a'}</td>
              <td><div className="rb"><i className={f.aboveAppetite ? 'hi' : ''} style={{ width: (f.active ? f.residual : 0) + '%' }} /><b style={{ left: f.inherent + '%' }} /><u style={{ left: ap + '%' }} /></div></td>
              <td className={'nw ' + (f.aboveAppetite ? 'bad' : 'mono-muted')}>{f.active ? (f.aboveAppetite ? '+' + (f.residual - ap) + ' over' : (ap - f.residual) + ' under') : 'inactive'}</td></Row>;
          })}</tbody></table></div>
      <div className="fig"><Tab n="3.3" title="Method" cap="Every factor is visible in each deployment’s dossier." />
        <div className="method">
          <p><b>Inherent</b> = 100 × (1 − e<sup>−raw/25</sup>), where raw = T × S × A × U × O × E.</p>
          <table className="t" style={{ maxWidth: 820 }}><thead><tr><th>Factor</th><th>Meaning</th><th>Values</th></tr></thead><tbody>
            <tr><td>T</td><td>Risk tier</td><td>U 5, H 4, X 3.5, L 2.5, M 1</td></tr>
            <tr><td>S</td><td>Data sensitivity</td><td>1 + class index (0 to 3), plus 1 for PHI, special category or biometric; max 5</td></tr>
            <tr><td>A</td><td>Audience</td><td>External 1.4, internal 1</td></tr>
            <tr><td>U</td><td>Scale</td><td>1 + log<sub>10</sub>(users) ÷ 3</td></tr>
            <tr><td>O</td><td>Autonomy</td><td>In the loop 1, in command 1.15, on the loop 1.3, none 1.6</td></tr>
            <tr><td>E</td><td>Boundary</td><td>Internal only 1, external 1.15, external provider may train on inputs 1.4</td></tr></tbody></table>
          <p style={{ marginTop: 8 }}><b>Residual</b> = inherent × (1 − m), where m = 0.85 × weight of applicable controls in place ÷ weight of applicable controls. Weights: {A.CONTROLS.map((c: Any) => c[1] + ' ' + A.CW[c[0]]).join(', ')}. Vendor assessment is not applicable without external models, DPIA without personal data, and disclosure for internal minimal-tier systems. The 0.85 ceiling reflects that controls never remove all risk.</p>
        </div></div>
    </Page>);
}

/* sheet 04: findings */
export function FindingsSheet() {
  const { A } = useAA();
  const deps = A.visibleDeps(), fd = A.allFindings(deps);
  const by: Record<string, number> = {}; A.SEV.forEach((s: string) => { by[s] = fd.filter((x: Any) => x.rule.severity === s).length; });
  fd.sort((a: Any, b: Any) => A.SEV.indexOf(a.rule.severity) - A.SEV.indexOf(b.rule.severity) || (a.rule.id < b.rule.id ? -1 : a.rule.id > b.rule.id ? 1 : 0) || (a.d.id < b.d.id ? -1 : 1));
  return (
    <Page n={4} title="Rule engine findings" lede="Deterministic rules evaluated against every deployment. Rules live in App. A as JSON and can be edited, disabled or extended.">
      <Tiles list={A.SEV.map((s: string) => [s, by[s], by[s] > 0 && (s === 'Critical' || s === 'High')]).concat([['Deployments affected', A.uniq(fd.map((x: Any) => x.d.id)).length, false]])} />
      <div className="fig"><Tab n="4.1" title="Findings" cap="Ordered by severity, then rule. Evidence lists the facts that made the rule fire." />
        <table className="t"><thead><tr><th>Severity</th><th>Rule</th><th>Finding</th><th>Deployment</th><th>Evidence</th><th>Reference</th></tr></thead>
          <tbody>{fd.map((x: Any, i: number) => <Row key={i} id={x.d.id}><td><SevTag s={x.rule.severity} /></td><td className="mono-muted nw">{x.rule.id}</td><td>{x.rule.title}</td>
            <td><TierChip t={x.d.tier} /> {x.d.id + ' ' + x.d.name}</td><td className="ev">{x.trace.map((t: string, j: number) => <Fragment key={j}>{j ? <br /> : null}{t}</Fragment>)}</td><td className="mono-muted">{x.rule.ref || ''}</td></Row>)}
            {fd.length ? null : <tr><td colSpan={6} className="good">No rule fires on the deployments in view.</td></tr>}</tbody></table></div>
      <div className="fig"><Tab n="4.2" title="Rule pack" cap="Each rule’s condition in plain form, and how often it fires on the deployments in view." />
        <table className="t"><thead><tr><th>Rule</th><th>Severity</th><th>Title</th><th>Condition</th><th className="r">Fires</th><th>Rationale</th></tr></thead>
          <tbody>{A.DB.rules.map((r: Any) => {
            const n = fd.filter((x: Any) => x.rule === r).length;
            return <tr key={r.id} className={r.enabled === false ? 'off' : undefined}><td className="mono-muted nw">{r.id}</td><td><SevTag s={r.severity || 'Low'} /></td><td>{r.title}{r.enabled === false ? <> <span className="mono-muted">(disabled)</span></> : null}</td>
              <td className="ev">{A.condText(r.when)}</td><td className={'r' + (n ? ' bad' : '')}>{n}</td><td className="mono-muted">{r.rationale || ''}</td></tr>;
          })}</tbody></table></div>
    </Page>);
}

/* sheet 05: egress */
export function EgressSheet() {
  const { A } = useAA();
  const deps = A.visibleDeps().filter((d: Any) => d.status !== 'blocked' && d.status !== 'retired'), all = A.flows(deps);
  const ext = all.filter((x: Any) => x.m.external), sens = ext.filter((x: Any) => x.pers || x.sens >= 2), iss = sens.filter((x: Any) => x.issues.length);
  const prov: Record<string, Any> = {};
  ext.forEach((x: Any) => {
    const p = x.m.provider; const o = prov[p] = prov[p] || { p, models: {}, flows: 0, sens: 0, reg: 0, cats: {}, iss: 0, j: {}, dpa: {}, baa: {}, tr: {} };
    o.models[x.m.id] = 1; o.flows++; if (x.pers || x.sens >= 2) o.sens++; if (x.sens === 3) o.reg++; (x.s.categories || []).forEach((c: string) => { o.cats[c] = 1; }); if (x.issues.length) o.iss++;
    o.j[x.m.jurisdiction] = 1; o.dpa[x.m.dpa === true ? 'Yes' : x.m.dpa === false ? 'No' : 'n/a'] = 1; o.baa[x.m.baa === true ? 'Yes' : x.m.baa === false ? 'No' : 'n/a'] = 1; o.tr[x.m.trainsOnData] = 1;
  });
  const P = Object.keys(prov).map(k => prov[k]).sort((a, b) => b.sens - a.sens || b.flows - a.flows);
  const maxF = Math.max(1, ...P.map(p => p.flows));
  sens.sort((a: Any, b: Any) => b.issues.length - a.issues.length || b.sens - a.sens);
  return (
    <Page n={5} title="Data egress" lede="Every route by which confidential, regulated or personal data reaches a model outside the organisation, and the contractual and jurisdictional position of each.">
      <Tiles list={[['Flows in view', all.length, false, (all.length - ext.length) + ' stay inside'], ['Cross the boundary', ext.length, false], ['Carry sensitive data', sens.length, false], ['With issues', iss.length, iss.length > 0]]} />
      <div className="fig"><Tab n="5.1" title="Providers receiving data" cap="One row per external provider. Bars show flows; the darker part carries sensitive data." />
        <table className="t"><thead><tr><th>Provider</th><th>Models</th><th style={{ width: '22%' }}>Flows</th><th className="r">Sensitive</th><th className="r">Regulated</th><th>Categories received</th><th>Jurisdiction</th><th>DPA</th><th>BAA</th><th>Trains on inputs</th><th className="r">With issues</th></tr></thead>
          <tbody>{P.map(p => <tr key={p.p}><td>{p.p}</td><td>{Object.keys(p.models).map((id, i) => <Fragment key={id}>{i ? ' ' : ''}<L id={id} /></Fragment>)}</td>
            <td><div className="sb"><i style={{ width: (100 * p.flows / maxF) + '%' }} /><b style={{ width: (100 * p.sens / maxF) + '%' }} /><span>{p.flows}</span></div></td>
            <td className="r">{p.sens}</td><td className="r">{p.reg}</td><td>{Object.keys(p.cats).join(', ') || 'None'}</td><td>{Object.keys(p.j).join(', ')}</td>
            <td className={p.dpa.No ? 'bad' : ''}>{Object.keys(p.dpa).join('/')}</td><td className={p.baa.No && p.cats.PHI ? 'bad' : ''}>{Object.keys(p.baa).join('/')}</td>
            <td className={p.tr.Yes || p.tr.Unknown ? 'bad' : ''}>{Object.keys(p.tr).join('/')}</td><td className={'r' + (p.iss ? ' bad' : '')}>{p.iss}</td></tr>)}
            {P.length ? null : <tr><td colSpan={11} className="mono-muted">No flows cross the boundary.</td></tr>}</tbody></table></div>
      <div className="fig"><Tab n="5.2" title="Boundary crossings carrying sensitive data" cap="Source, through deployment, to external model. Issues are evaluated per flow." />
        <table className="t"><thead><tr><th>Source</th><th>Type</th><th>Class</th><th>Categories</th><th></th><th>Deployment</th><th></th><th>Model</th><th>Provider</th><th>Residency</th><th>Issues</th></tr></thead>
          <tbody>{sens.map((x: Any, i: number) => <Row key={i} id={x.d.id}><td className="nw"><L id={x.s.id} /> {x.s.name}</td><td className="mono-muted">{x.s.type}</td><td className={x.sens === 3 ? 'good' : ''}>{x.s.classification}</td>
            <td>{(x.s.categories || []).join(', ') || '·'}</td><td className="mono-muted">→</td><td><TierChip t={x.d.tier} /> {x.d.id}</td><td className="mono-muted">→</td><td className="nw"><L id={x.m.id} /> {x.m.name}</td><td>{x.m.provider}</td>
            <td className="nw">{(x.s.residency || '?') + ' → ' + x.m.jurisdiction}</td><td className={x.issues.length ? 'bad' : 'good'}>{x.issues.length ? x.issues.join('; ') : '✓ None'}</td></Row>)}
            {sens.length ? null : <tr><td colSpan={11} className="mono-muted">No sensitive data crosses the boundary.</td></tr>}</tbody></table>
        <p className="rule-note">Internal and self-hosted models are excluded from this table. Issues: no DPA or training use where data is personal or confidential; no BAA where PHI is present; personal data whose source residency differs from the model jurisdiction; consumer services; unsanctioned use.</p></div>
    </Page>);
}

/* sheet 06: impact */
export function ImpactSheet({ view }: { view?: React.RefObject<HTMLDivElement> }) {
  const { A, st, redraw, go, print } = useAA();
  const { DB } = A;
  const P: string[] = A.providers();
  if (!st.impact) { const k = A.kindOf(st.sel); st.impact = (k === 'src' || k === 'mdl') ? { k, id: st.sel } : { k: 'provider', id: P.slice().sort((a, b) => A.scenario({ k: 'provider', id: b }).hit.length - A.scenario({ k: 'provider', id: a }).hit.length)[0] }; }
  const t = st.impact, sc = A.scenario(t);
  const users = A.sum(sc.hit.map((d: Any) => +d.users || 0)), units = A.uniq(sc.hit.map((d: Any) => d.bu)), hi = sc.hit.filter((d: Any) => d.tier === 'H' || d.tier === 'U').length, ext = sc.hit.filter((d: Any) => d.audience === 'External').length;
  const regs = A.uniq([].concat(...sc.hit.map((d: Any) => d.sources))).map(A.src).filter((s: Any) => s && s.classification === 'Regulated');
  const setScn = (k: string, id: string) => { st.impact = { k, id }; redraw(); if (view?.current) view.current.scrollTop = 0; };
  const pin = () => { st.pin = A.scenarioNodes(t, A.scenario(t)); go('schematic'); };
  const rows = P.map(p => { const s2 = A.scenario({ k: 'provider', id: p }); return { p, n: s2.hit.length, sole: s2.sole.length, users: A.sum(s2.hit.map((d: Any) => +d.users || 0)), hi: s2.hit.filter((d: Any) => d.tier === 'H' || d.tier === 'U').length, units: A.uniq(s2.hit.map((d: Any) => d.bu)).length, ext: DB.models.some((m: Any) => m.provider === p && m.external) }; })
    .sort((a, b) => b.n - a.n || b.users - a.users);
  const mx = Math.max(1, ...rows.map(r => r.n));
  const srows = DB.sources.map((s: Any) => { const s2 = A.scenario({ k: 'src', id: s.id }); const ms = A.uniq([].concat(...s2.hit.map((d: Any) => d.models))).map(A.mdl).filter(Boolean); return { s, n: s2.hit.length, ext: ms.filter((m: Any) => m.external).length, prov: A.uniq(ms.filter((m: Any) => m.external).map((m: Any) => m.provider)).length }; })
    .filter((r: Any) => r.n).sort((a: Any, b: Any) => b.prov - a.prov || b.n - a.n);
  const scnRow = (sel: boolean, k: string, id: string, children: ReactNode) => <tr key={k + id} className={'row' + (sel ? ' sel' : '')} data-scn={k + '|' + id} onClick={print ? undefined : () => setScn(k, id)}>{children}</tr>;
  return (
    <Page n={6} title="Impact and concentration" lede="Pick a provider, model or data source and see what depends on it if it is breached, banned, withdrawn or goes down. This sheet ignores the filters: impact is about the whole estate.">
      {print ? null : <div className="scn"><label>Scenario <select id="scn" value={t.k + '|' + t.id} onChange={e => { const v = e.target.value.split('|'); st.impact = { k: v[0], id: v.slice(1).join('|') }; redraw(); }}>
        <optgroup label="Providers">{P.map(p => <option key={p} value={'provider|' + p}>{p}</option>)}</optgroup>
        <optgroup label="Models">{DB.models.map((m: Any) => <option key={m.id} value={'mdl|' + m.id}>{m.id + ' ' + m.name}</option>)}</optgroup>
        <optgroup label="Data sources">{DB.sources.map((s: Any) => <option key={s.id} value={'src|' + s.id}>{s.id + ' ' + s.name}</option>)}</optgroup></select></label>{' '}
        <button className="btn" type="button" data-pin="1" onClick={pin}>Show on Fig. 1.1</button></div>}
      <div className="fig"><Fig n="6.1" title={'Blast radius: ' + sc.label} cap={'Sole dependency means the deployment has no other ' + (t.k === 'src' ? 'data source' : 'model') + ' and stops entirely.'} />
        <Tiles list={[['Deployments affected', sc.hit.length, sc.hit.length > 0], ['Stop entirely', sc.sole.length, sc.sole.length > 0, 'sole dependency'], ['Users affected', users.toLocaleString('en-US'), false], ['Business units', units.length, false],
          ['High or prohibited', hi, hi > 0], ['External audiences', ext, ext > 0], ['Regulated sources in path', regs.length, regs.length > 0]]} />
        <table className="t"><thead><tr><th>Deployment</th><th>Unit</th><th>Tier</th><th>Status</th><th className="r">Users</th><th>Audience</th><th>Effect</th></tr></thead>
          <tbody>{sc.hit.map((d: Any) => { const so = sc.sole.indexOf(d) >= 0; return <Row key={d.id} id={d.id}><td>{d.id + ' ' + d.name}</td><td>{d.bu}</td><td><TierLabel t={d.tier} d={d} /></td><td className="nw">{statusText(A, d.status, d)}</td>
            <td className="r">{(+d.users || 0).toLocaleString('en-US')}</td><td>{d.audience}</td><td className={so ? 'bad' : ''}>{so ? 'Stops entirely' : 'Degraded'}</td></Row>; })}
            {sc.hit.length ? null : <tr><td colSpan={7} className="mono-muted">Nothing depends on this.</td></tr>}</tbody></table></div>
      <div className="fig"><Tab n="6.2" title="Concentration by provider" cap="How much of the estate leans on each provider. Select a row to run it as the scenario." />
        <table className="t"><thead><tr><th>Provider</th><th>Boundary</th><th style={{ width: '26%' }}>Deployments</th><th className="r">Sole dependency</th><th className="r">Users</th><th className="r">High or prohibited</th><th className="r">Units</th></tr></thead>
          <tbody>{rows.map(r => scnRow(t.k === 'provider' && t.id === r.p, 'provider', r.p, <><td>{r.p}</td><td className="mono-muted">{r.ext ? 'EXT' : 'INT'}</td>
            <td><div className="sb"><i style={{ width: (100 * r.n / mx) + '%' }} /><b style={{ width: (100 * r.sole / mx) + '%' }} /><span>{r.n}</span></div></td>
            <td className={'r' + (r.sole ? ' bad' : '')}>{r.sole}</td><td className="r">{r.users.toLocaleString('en-US')}</td><td className={'r' + (r.hi ? ' bad' : '')}>{r.hi}</td><td className="r">{r.units}</td></>))}</tbody></table>
        <p className="rule-note">Darker bar segment: deployments that would stop entirely.</p></div>
      <div className="fig"><Tab n="6.3" title="Data source fan-out" cap="How far each source spreads: the more external providers it reaches, the larger the breach surface." />
        <table className="t"><thead><tr><th>Source</th><th>Type</th><th>Class</th><th>Categories</th><th className="r">Deployments</th><th className="r">External models</th><th className="r">External providers</th></tr></thead>
          <tbody>{srows.map((r: Any) => scnRow(t.k === 'src' && t.id === r.s.id, 'src', r.s.id, <><td>{r.s.id + ' ' + r.s.name}</td><td className="mono-muted">{r.s.type}</td><td>{r.s.classification}</td><td>{(r.s.categories || []).join(', ') || '·'}</td>
            <td className="r">{r.n}</td><td className="r">{r.ext}</td><td className={'r' + (r.prov > 1 && (r.s.categories || []).length ? ' bad' : '')}>{r.prov}</td></>))}</tbody></table></div>
    </Page>);
}
