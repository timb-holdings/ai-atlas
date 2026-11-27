// Sheets 07 to 10 of the AI Deployment Atlas (web/js/05-governance.js), in React:
// the obligations crosswalk, review cadence and gap age, ownership, and the register.
import { Fragment, type ReactNode } from 'react';
import { L, Page, Row } from './Analysis';
import { Bar, Fig, SevTag, Tab, TierChip, TierLabel, Tiles, statusText, useAA, type Any } from './ui';

/* sheet 07: obligations crosswalk */
export function ObligationsSheet({ view }: { view?: React.RefObject<HTMLDivElement> }) {
  const { A, select, print } = useAA();
  const { DB } = A;
  const deps = A.visibleDeps().filter((d: Any) => d.status !== 'retired');
  const OBL = A.OBL(), fws: string[] = A.uniq(OBL.map((o: Any) => o.fw));
  const ms = (DB.obligations && DB.obligations.milestones) || [];
  const W = Math.min(980, Math.max(640, (view?.current?.clientWidth || 900) - 60)), H = 140, x0 = A.parseD('2025-01-01'), x1 = A.parseD('2029-01-01');
  const X = (d: Any) => 20 + (W - 40) * (d - x0) / (x1 - x0);
  const years: ReactNode[] = [];
  for (let yr = 2025; yr <= 2029; yr++) { const xx = X(A.parseD(yr + '-01-01')); years.push(<Fragment key={yr}><line className="gl" x1={xx} x2={xx} y1={64} y2={76} /><text className="ax" x={xx} y={88} textAnchor="middle">{yr}</text></Fragment>); }
  const tx = X(A.TODAY), pk = DB.obligations || {};
  const tot: Record<string, Any> = {};
  const lede = 'What each deployment owes under each framework, and whether the register holds the evidence. Jurisdictions in scope: ' + (DB.meta.jurisdictions || []).join(', ') + '. Sector: ' + (DB.meta.sector.healthcareProvider ? 'health care provider' : 'not a health care provider') + ', ' + (DB.meta.sector.publicSector ? 'public sector' : 'private sector') + '. Set both in App. A.';
  const sel = (id: string) => print ? undefined : () => { A.st.pin = null; select(id); };
  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <div className="sheethd"><div className="sn">SHEET 7</div><h1>Obligations crosswalk</h1><p>{lede}</p></div>
      <div className="fig"><Fig n="7.1" title="Key dates" cap={'Obligations pack ' + (pk.version || 'custom') + ', as of ' + A.fmtD(pk.asOf) + '. Filled marks are in force. ' + (pk.notes || '')} />
        <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Timeline of obligations"><line className="axl" x1={20} x2={W - 20} y1={60} y2={60} />
          {years}
          {ms.map((m: Any, i: number) => {
            const d = A.parseD(m[0]), xx = X(d), up = i % 2 === 0, hi = (i % 4) < 2, past = d <= A.TODAY, ty = up ? (hi ? 12 : 28) : (hi ? 108 : 124), ly = up ? ty + 3 : ty - 10, end = xx > W - 230;
            return <Fragment key={i}><line className={past ? 'tlp' : 'tlf'} x1={xx} x2={xx} y1={up ? ly : 70} y2={up ? 70 : ly} /><circle cx={xx} cy={70} r={3.5} className={past ? 'tdp' : 'tdf'} />
              <text className="ax" x={end ? xx - 4 : xx + 4} y={ty} textAnchor={end ? 'end' : undefined}>{A.fmtDate(d) + ': ' + m[1]}</text></Fragment>;
          })}
          <line className="today" x1={tx} x2={tx} y1={52} y2={88} /><text className="ax todayt" x={tx + 4} y={58}>TODAY</text></svg></div>
      <div className="fig"><Fig n="7.2" title="Evidence heatmap" cap="Each cell is one obligation for one deployment. Dotted cells are not yet in force: the mark shows readiness. Select a cell for the evidence checklist." />
        <div className="hmwrap"><table className="hm"><thead>
          <tr><th className="dh" rowSpan={2}>Deployment</th>{fws.map(fw => <th key={fw} className="fwh" colSpan={OBL.filter((o: Any) => o.fw === fw).length}>{fw}</th>)}</tr>
          <tr>{OBL.map((o: Any) => <th key={o.id} className="oh" data-tip={'<b>' + A.esc(o.short + ' · ' + o.label) + '</b>' + (o.from ? '<br>In force ' + A.esc(A.fmtD(o.from)) : '')}><span>{o.short}</span></th>)}</tr></thead>
          <tbody>{deps.map((d: Any) => <tr key={d.id}><td className="dh"><L id={d.id} /> {A.trunc(d.name, 30)}</td>
            {OBL.map((o: Any) => {
              const r = A.obStatus(o, d), t = tot[o.id] = tot[o.id] || { app: 0, met: 0 };
              if (r.s !== 'na' && r.s !== 'org') { t.app++; if (r.s === 'met') t.met++; }
              const tip = '<b>' + A.esc(d.id + ' · ' + o.short + ' ' + o.label) + '</b><br>' + A.OB_NAME[r.s] + (r.fut ? ' (in force ' + A.esc(A.fmtD(r.from)) + ')' : '') + (r.ev && r.ev.length ? '<br>' + r.ev.map((e: Any) => (e.v ? '✓ ' : '✗ ') + A.esc(e.l)).join('<br>') : '');
              return <td key={o.id} className={'hc ob-' + r.s + (r.fut ? ' fut' : '')} data-sel={d.id} data-tip={tip} onClick={sel(d.id)}>{A.OB_GLYPH[r.s]}</td>;
            })}</tr>)}
            <tr className="tot"><td className="dh">Met where applicable</td>{OBL.map((o: Any) => { const t = tot[o.id]; return <td key={o.id} className="hc">{t && t.app ? Math.round(100 * t.met / t.app) + '%' : '·'}</td>; })}</tr>
          </tbody></table></div>
        <div className="legend-h">{['met', 'part', 'gap', 'org', 'na'].map(k => <span key={k}><i className={'hc ob-' + k}>{A.OB_GLYPH[k]}</i> {A.OB_NAME[k]}</span>)}<span><i className="hc ob-met fut">✓</i> Not yet in force</span></div>
        <p className="rule-note">Evidence is what the atlas records; it is not legal advice. Mapping is at article or clause level, and organisation-level duties (AI literacy, ISO/IEC 42001 A.2 to A.4) need evidence held outside the register. Texas TRAIGA duties beyond prohibited uses apply only to health care providers and public bodies.</p></div>
    </div>);
}

/* sheet 08: reviews and gap age */
export function ReviewsSheet({ view }: { view?: React.RefObject<HTMLDivElement> }) {
  const { A, select, print } = useAA();
  const { DB } = A;
  const deps = A.visibleDeps().filter(A.active);
  const info = deps.map((d: Any) => ({ d, r: A.reviewInfo(d) })).sort((a: Any, b: Any) => (a.r.days == null ? -1e9 : a.r.days) - (b.r.days == null ? -1e9 : b.r.days));
  const od = info.filter((x: Any) => x.r.days == null || x.r.days < 0).length, b30 = info.filter((x: Any) => x.r.days >= 0 && x.r.days <= 30).length, b60 = info.filter((x: Any) => x.r.days > 30 && x.r.days <= 60).length, b90 = info.filter((x: Any) => x.r.days > 60 && x.r.days <= 90).length;
  const beyond = info.filter((x: Any) => x.r.beyond).length, cad = DB.meta.reviewCadenceMonths;
  const W = Math.min(1000, Math.max(680, (view?.current?.clientWidth || 900) - 60)), lab = 250, rh = 19, top = 30, H = top + info.length * rh + 30;
  const a = new Date(A.TODAY); a.setDate(a.getDate() - 120); const b = new Date(A.TODAY); b.setDate(b.getDate() + 240);
  const X = (d: Any) => { const v = Math.max(+a, Math.min(+b, +d)); return lab + (W - lab - 20) * (v - +a) / (+b - +a); };
  const d30 = new Date(A.TODAY); d30.setDate(d30.getDate() + 30); const d90 = new Date(A.TODAY); d90.setDate(d90.getDate() + 90);
  const months: ReactNode[] = [];
  for (let m = new Date(a.getFullYear(), a.getMonth() + 1, 1); m <= b; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const xx = X(m); months.push(<Fragment key={+m}><line className="gl" x1={xx} x2={xx} y1={top - 6} y2={top + info.length * rh} /><text className="ax" x={xx + 3} y={top - 10}>{A.MON[m.getMonth()] + (m.getMonth() === 0 ? ' ' + m.getFullYear() : '')}</text></Fragment>);
  }
  const tx = X(A.TODAY);
  const gl: Any[] = [];
  deps.forEach((d: Any) => { A.F(d).gaps.forEach((k: string) => { const since = d.gapSince && d.gapSince[k]; gl.push({ d, k, since, age: since ? A.daysBetween(A.parseD(since), A.TODAY) : null }); }); });
  gl.sort((x, y) => (y.age == null ? -1 : y.age) - (x.age == null ? -1 : x.age));
  const mx = Math.max(30, ...gl.map(g => g.age || 0));
  const el: Any[] = [];
  deps.forEach((d: Any) => { A.CONTROLS.forEach((c: Any) => { const k = c[0]; if (!d.controls[k]) return; const x = A.evExpiry(d, k); if (!x) return; const dd = A.daysBetween(A.TODAY, x); if (dd <= 90) el.push({ d, k, x, dd, e: A.evOf(d, k) }); }); });
  el.sort((p, q) => p.dd - q.dd);
  return (
    <Page n={8} title="Review cadence and gap age" lede={'When each active deployment is next due, measured against the cadence its tier demands, and how long each control gap has been open. Cadence: ' + A.TIER_ORDER.map((t: string) => t + ' every ' + A.plural(+cad[t], 'month')).join(', ') + '.'}>
      <Tiles list={[['Overdue', od, od > 0], ['Due in 30 days', b30, b30 > 0], ['31 to 60 days', b60, false], ['61 to 90 days', b90, false], ['Set beyond cadence', beyond, beyond > 0, 'next date later than tier allows']]} />
      <div className="fig"><Fig n="8.1" title="Review calendar" cap="Hollow circle: last review. Diamond: the earlier of the scheduled date and the cadence limit; red when passed. Short tick: a scheduled date that runs past cadence. Shaded bands: next 30 and 90 days." />
        <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Review calendar">
          <rect className="band1" x={X(A.TODAY)} y={top - 6} width={X(d30) - X(A.TODAY)} height={info.length * rh + 6} /><rect className="band2" x={X(d30)} y={top - 6} width={X(d90) - X(d30)} height={info.length * rh + 6} />
          {months}
          {info.map((x: Any, i: number) => {
            const y = top + i * rh + rh / 2, r = x.r, d = x.d, late = r.days == null || r.days < 0, lr = A.parseD(d.lastReview);
            const tip = '<b>' + A.esc(d.id + ' · ' + d.name) + '</b><br>Last review: ' + A.esc(A.fmtD(d.lastReview)) + '<br>Due: ' + A.esc(A.fmtDate(r.eff)) + (r.days != null ? ' (' + (r.days < 0 ? A.plural(-r.days, 'day') + ' overdue' : 'in ' + A.plural(r.days, 'day')) + ')' : '') + '<br>Cadence: ' + A.plural(r.cad, 'month') + (r.beyond ? '<br>Next review set beyond cadence' : '');
            return <g key={d.id} className="rrow" data-sel={d.id} data-tip={tip} onClick={print ? undefined : () => { A.st.pin = null; select(d.id); }}>
              <rect x={0} y={y - rh / 2} width={W} height={rh} className="rhit" />
              <rect x={2} y={y - 6} width={12} height={12} className={'t-' + d.tier} fill={d.tier === 'X' ? 'var(--tX)' : 'var(--t' + d.tier + ')'} /><text className="tierS" x={8} y={y + 3.5} textAnchor="middle">{d.tier === 'X' ? '?' : d.tier}</text>
              <text className="ax lbl2" x={20} y={y + 3}>{d.id + ' ' + A.trunc(d.name, 32)}</text>
              {lr && r.eff ? <line className="span" x1={X(lr)} x2={X(r.eff)} y1={y} y2={y} /> : null}
              {lr ? <circle className="lastm" cx={X(lr)} cy={y} r={3.5} /> : null}
              {r.beyond && r.next ? <path className="beyondm" d={`M${X(r.next)} ${y - 4}v8`} /> : null}
              {r.eff ? <path className={'due' + (late ? ' late' : '')} d={`M${X(r.eff)} ${y - 5}l5 5l-5 5l-5-5z`} /> : <text className="ax bad" x={lab + 4} y={y + 3}>Never reviewed, nothing scheduled</text>}
            </g>;
          })}
          <line className="today" x1={tx} x2={tx} y1={top - 6} y2={top + info.length * rh + 4} /><text className="ax todayt" x={tx} y={top + info.length * rh + 16} textAnchor="middle">TODAY</text></svg></div>
      <div className="fig"><Tab n="8.2" title="Open control gaps by age" cap="Age runs from the date the gap was first recorded in a saved revision. New gaps are dated automatically when you save." />
        <table className="t"><thead><tr><th>Deployment</th><th>Tier</th><th>Missing control</th><th>Open since</th><th className="r">Age</th><th style={{ width: '28%' }}></th></tr></thead>
          <tbody>{gl.map((g, i) => <Row key={i} id={g.d.id}><td>{g.d.id + ' ' + g.d.name}</td><td><TierChip t={g.d.tier} /></td><td>{A.CTL_NAME[g.k]}</td><td>{g.since ? A.fmtD(g.since) : 'Not yet dated'}</td>
            <td className={'r' + (g.age > 90 ? ' bad' : '')}>{g.age == null ? '·' : A.plural(g.age, 'day')}</td><td>{g.age == null ? '' : <Bar pct={100 * g.age / mx} cls={g.age > 90 ? 'hi' : ''} />}</td></Row>)}
            {gl.length ? null : <tr><td colSpan={6} className="good">No open gaps on active deployments in view.</td></tr>}</tbody></table></div>
      <div className="fig"><Tab n="8.3" title="Evidence expired or expiring within 90 days" cap="Expired evidence no longer supports its control, so the control counts as a gap until renewed. Validity periods are set in Settings." />
        <table className="t"><thead><tr><th>Deployment</th><th>Control</th><th>Evidence</th><th>Reviewer</th><th>Expires</th><th className="r">Days</th></tr></thead>
          <tbody>{el.map((x, i) => <tr key={i} className="row" data-sel={x.d.id} onClick={print ? undefined : () => { A.st.pin = null; select(x.d.id); }}><td>{x.d.id + ' ' + x.d.name}</td><td>{A.CTL_NAME[x.k]}</td><td>{A.trunc((x.e && x.e.ref) || '', 48)}</td><td>{(x.e && x.e.reviewer) || ''}</td>
            <td className="nw">{A.iso(x.x)}</td><td className={'r ' + (x.dd < 0 ? 'bad' : 'warnc')}>{x.dd < 0 ? 'expired ' + (-x.dd) : x.dd}</td></tr>)}
            {el.length ? null : <tr><td colSpan={6} className="mono-muted">Nothing expired or expiring in the next 90 days.</td></tr>}</tbody></table></div>
    </Page>);
}

/* sheet 09: ownership */
export function OwnersSheet() {
  const { A, st, redraw, select, print } = useAA();
  const { DB } = A;
  const deps = A.visibleDeps().filter((d: Any) => d.status !== 'retired'), lim = +DB.meta.ownerHighRiskLimit || 1;
  const by: Record<string, Any[]> = {}; deps.forEach((d: Any) => { const o = (d.owner && d.owner.trim()) || 'Unassigned'; (by[o] = by[o] || []).push(d); });
  const rows = Object.keys(by).map(o => {
    const l = by[o];
    return { o, l, hi: l.filter(d => d.tier === 'H' || d.tier === 'U').length, gaps: A.sum(l.map(d => A.F(d).gapCount)), fc: A.sum(l.map(d => A.F(d).findings.filter((x: Any) => x.rule.severity === 'Critical' || x.rule.severity === 'High').length)),
      res: A.sum(l.filter(A.active).map(d => A.F(d).residual)), mx: Math.max(0, ...l.filter(A.active).map(d => A.F(d).residual)) };
  }).sort((a, b) => b.res - a.res);
  const mres = Math.max(1, ...rows.map(r => r.res));
  const over = rows.filter(r => r.hi > lim).length, un = by.Unassigned ? by.Unassigned.length : 0;
  const execs = DB.meta.unitExecutives || {}, noExec = DB.businessUnits.filter((b: string) => !(execs[b] && String(execs[b]).trim()));
  const attOver = deps.filter((d: Any) => A.F(d).attestationOverdue);
  const setBu = (b: string) => { st.bu = st.bu === b ? '' : b; redraw(); };
  return (
    <Page n={9} title="Ownership and accountability" lede={'Who carries the risk. Owners above the high-risk limit (' + lim + ') and units without an accountable executive are flagged. Set both in App. A.'}>
      <Tiles list={[['Owners', rows.length, false], ['Over high-risk limit', over, over > 0], ['Unassigned deployments', un, un > 0], ['Units without an executive', noExec.length, noExec.length > 0], ['Attestations overdue', attOver.length, attOver.length > 0, 'every ' + A.plural(+(DB.meta.attestationMonths || 6), 'month')]]} />
      <div className="fig"><Tab n="9.1" title="Load by owner" cap="Bars show the sum of residual risk across each owner’s active deployments." />
        <table className="t"><thead><tr><th>Owner</th><th className="r">Deployments</th><th className="r">High or prohibited</th><th className="r">Gaps</th><th className="r">Critical or high findings</th><th className="r">Max residual</th><th style={{ width: '26%' }}>Residual load</th><th>Deployments</th></tr></thead>
          <tbody>{rows.map(r => { const fl = r.o === 'Unassigned' || r.hi > lim; return <tr key={r.o}><td className={fl ? 'bad' : ''}>{r.o + (r.hi > lim ? ' ⚠' : '')}</td><td className="r">{r.l.length}</td><td className={'r' + (r.hi > lim ? ' bad' : '')}>{r.hi}</td>
            <td className={'r' + (r.gaps ? ' bad' : '')}>{r.gaps}</td><td className={'r' + (r.fc ? ' bad' : '')}>{r.fc}</td><td className="r">{r.mx}</td>
            <td><div className="sb"><i style={{ width: (100 * r.res / mres) + '%' }} /><span>{r.res}</span></div></td><td>{r.l.map((d: Any, i: number) => <Fragment key={d.id}>{i ? ' ' : ''}<L id={d.id} /></Fragment>)}</td></tr>; })}</tbody></table></div>
      <div className="fig"><Tab n="9.3" title="Owner attestations" cap={'When each active deployment’s owner last confirmed its record. Record one from the deployment’s dossier.'} />
        <table className="t"><thead><tr><th>Deployment</th><th>Owner</th><th>Last attested</th><th>By</th><th>Next due</th><th></th></tr></thead>
          <tbody>{deps.filter(A.active).slice().sort((a: Any, b: Any) => { const x = A.attestDue(a), y = A.attestDue(b); return (x ? x.getTime() : 0) - (y ? y.getTime() : 0); }).map((d: Any) => {
            const a2 = d.attestation || {}, due = A.attestDue(d), odue = !due || due < A.TODAY;
            return <tr key={d.id} className="row" data-sel={d.id} onClick={print ? undefined : () => { A.st.pin = null; select(d.id); }}><td>{d.id + ' ' + d.name}</td><td>{d.owner || 'Unassigned'}</td><td>{a2.date ? A.fmtD(a2.date) : 'Never'}</td><td>{a2.by || ''}</td>
              <td className={odue ? 'bad' : ''}>{due ? A.iso(due) : 'Now'}</td><td>{odue ? <span className="bad">Overdue</span> : <span className="good">{'✓'}</span>}</td></tr>;
          })}</tbody></table></div>
      <div className="fig"><Tab n="9.2" title="Accountable executives by unit" cap="The executive who signs off risk acceptance for each unit." />
        <table className="t" style={{ maxWidth: 900 }}><thead><tr><th>Business unit</th><th>Accountable executive</th><th className="r">Deployments</th><th className="r">High or prohibited</th><th className="r">Residual load</th><th className="r">Findings</th></tr></thead>
          <tbody>{DB.businessUnits.map((b: string) => { const l = deps.filter((d: Any) => d.bu === b), ex = execs[b] && String(execs[b]).trim();
            return <tr key={b}><td><span className="lnk" data-bu={b} onClick={() => setBu(b)}>{b}</span></td><td className={ex ? '' : 'bad'}>{ex || 'None named'}</td><td className="r">{l.length}</td>
              <td className="r">{l.filter((d: Any) => d.tier === 'H' || d.tier === 'U').length}</td><td className="r">{A.sum(l.filter(A.active).map((d: Any) => A.F(d).residual))}</td><td className="r">{A.sum(l.map((d: Any) => A.F(d).findingsCount))}</td></tr>; })}</tbody></table></div>
    </Page>);
}

/* sheet 10: register */
export function RegisterSheet() {
  const { A, st, redraw } = useAA();
  const deps = A.visibleDeps().slice();
  const cols: [string, string][] = [['id', 'ID'], ['name', 'Deployment'], ['bu', 'Unit'], ['owner', 'Owner'], ['model', 'Model'], ['tier', 'Tier'], ['status', 'Status'], ['sens', 'Data'], ['res', 'Residual'], ['fd', 'Findings'], ['ctl', 'Controls'], ['next', 'Next review']];
  const val = (d: Any, k: string) => {
    const f = A.F(d);
    if (k === 'model') return d.models.map((id: string) => { const m = A.mdl(id); return m ? m.name : id; }).join(', ');
    if (k === 'tier') return A.TIER_ORDER.indexOf(d.tier);
    if (k === 'sens') return f.sensitivity;
    if (k === 'res') return f.active ? -f.residual : 1;
    if (k === 'fd') return -(A.sum(f.findings.map((x: Any) => A.SEV_W[x.rule.severity] || 1)));
    if (k === 'ctl') return -f.gapCount;
    if (k === 'next') { const r = A.reviewInfo(d); return r.eff ? A.iso(r.eff) : '0000'; }
    if (k === 'status') return Object.keys(A.STATUS).indexOf(d.status);
    return String(d[k] || '').toLowerCase();
  };
  const sort = st.sort && st.sort.k ? st.sort : (st.sort = { k: 'id', d: 1 });
  const sk = sort.k, sd = sort.d;
  deps.sort((a: Any, b: Any) => { const x = val(a, sk), y = val(b, sk); return (x < y ? -1 : x > y ? 1 : 0) * sd || (a.id < b.id ? -1 : 1); });
  const by = (k: string) => { if (st.sort.k === k) st.sort.d *= -1; else st.sort = { k, d: 1 }; redraw(); };
  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <div className="sheethd"><div className="sn">SHEET 10</div><h1>Register</h1><p>Every deployment in view. Select a column heading to re-sort and a row to open its dossier. Use + Deployment above to add one.</p></div>
      <div className="fig"><table className="t"><thead><tr>{cols.map(c => <th key={c[0]} className="sort" data-sort={c[0]} onClick={() => by(c[0])}>{c[1]}{sk === c[0] ? <> <span className="ar">{sd > 0 ? '▴' : '▾'}</span></> : null}</th>)}</tr></thead>
        <tbody>{deps.map((d: Any) => {
          const f = A.F(d), req = A.required(d), have = req.filter((k: string) => A.on(d, k)).length, r = A.reviewInfo(d), od = A.overdue(d), ts = A.topSev(f.findings);
          return <Row key={d.id} id={d.id}><td className="mono-muted nw">{d.id}</td><td>{d.name}</td><td>{d.bu}</td><td>{d.owner || ''}</td><td>{val(d, 'model')}</td><td className="nw"><TierLabel t={d.tier} d={d} /></td>
            <td className="nw">{statusText(A, d.status, d)}</td><td>{A.SENS[f.sensitivity]}</td>
            <td className={'r' + (f.aboveAppetite ? ' bad' : '')}>{f.active ? f.residual : <span className="mono-muted">n/a</span>}</td>
            <td className="nw">{f.findingsCount ? <><SevTag s={ts} /> {f.findingsCount}</> : <span className="good">✓</span>}</td>
            <td className={'nw ' + (f.gapCount ? 'bad' : 'good')} data-tip={f.gapCount ? A.esc('Missing: ' + f.gaps.map((k: string) => A.CTL_NAME[k]).join(', ')) : undefined}>{f.active ? have + '/' + req.length + (f.gapCount ? '  ' + A.plural(f.gapCount, 'gap') : '  ✓') : <span className="mono-muted">n/a</span>}</td>
            <td className={'nw ' + (od ? 'bad' : '')}>{r.eff ? A.iso(r.eff) : 'Not set'}{od ? ' · overdue' : r.days != null && r.days <= 30 && f.active ? <> <span className="mono-muted">· {r.days}d</span></> : null}</td></Row>;
        })}
          {deps.length ? null : <tr><td colSpan={12} className="mono-muted">No deployments match the current filter.</td></tr>}</tbody></table></div>
    </div>);
}

export type { ReactNode };
