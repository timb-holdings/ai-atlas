// The AI Deployment Atlas's dossier (web/js/06-dossier.js), in React: an attention
// list when nothing is selected, otherwise the file for a deployment, data source or model.
import type { ReactNode } from 'react';
import { Btn, Kv, Ref, Sel, SevTag, TierChip, TierLabel, statusText, useAA, type Any } from './ui';

export function Dossier() {
  const { A, st } = useAA();
  const k = A.kindOf(st.sel);
  if (!k) return <Overview />;
  return k === 'dep' ? <DepDossier d={A.dep(st.sel)} /> : k === 'src' ? <SrcDossier s={A.src(st.sel)} /> : <MdlDossier m={A.mdl(st.sel)} />;
}

function Overview() {
  const { A } = useAA();
  const act = A.DB.deployments.filter(A.active);
  const worst = act.map((d: Any) => { const f = A.F(d); return { d, s: A.sum(f.findings.map((x: Any) => A.SEV_W[x.rule.severity] || 1)) * 3 + f.gapCount * 2 + f.residual / 10 }; })
    .filter((o: Any) => o.s > 2).sort((a: Any, b: Any) => b.s - a.s).slice(0, 7);
  return <>
    <div className="empty"><h3>Dossier</h3><p>Select a deployment, data source or model on any sheet to open its file, or add one with the + buttons above. Hover in Fig. 1.1 to trace lineage; press Esc to clear.</p></div>
    <div className="dz"><section><h4><i>§</i>Attention list</h4>
      {worst.length ? <div style={{ display: 'grid', gap: 5 }}>{worst.map((o: Any) => {
        const d = o.d, f = A.F(d);
        return <div key={d.id}><TierChip t={d.tier} /> <Sel id={d.id} cls="lnk">{d.id}</Sel> {d.name}<br />
          <span className="mono-muted">{'R' + f.residual + (f.gapCount ? ' · ' + A.plural(f.gapCount, 'gap') : '') + (f.findingsCount ? ' · ' + f.findings.slice(0, 3).map((x: Any) => x.rule.id + ' ' + x.rule.title).join(' · ') + (f.findingsCount > 3 ? ' · and ' + (f.findingsCount - 3) + ' more' : '') : '')}</span></div>;
      })}</div> : <p className="good">No findings or gaps on active deployments.</p>}
    </section></div>
  </>;
}

function Head({ kind, id, name, children }: { kind: string; id: string; name: string; children: ReactNode }) {
  const { openForm, print, spine, openSpine, A } = useAA();
  const sp = spine(id);
  return (
    <div className="hd"><div className="kind"><span>{kind} · {id}</span><span>
      {print ? null : <>{sp ? <Btn cls="sm" tip="Open the record this maps to in the spine" onClick={() => openSpine(sp)}>Spine</Btn> : null}{' '}<Btn cls="sm" onClick={() => openForm(A.kindOf(id), id)}>Edit</Btn></>}</span></div>
      <h3>{name}</h3><div className="pills">{children}</div></div>);
}
const Sec = ({ n, title, children }: { n: string; title: string; children: ReactNode }) => <section><h4><i>{n}</i>{title}</h4>{children}</section>;
const bad = (t: ReactNode) => <span className="bad">{t}</span>;
const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;

export function DepDossier({ d }: { d: Any }) {
  const { A, openForm, print } = useAA();
  const { DB } = A;
  const f = A.F(d), req = A.required(d), c = d.controls, r = A.reviewInfo(d), sc = f.score;
  const ss = d.sources, ms = d.models, n = Math.max(ss.length, ms.length, 1);
  const lin: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const sid = ss[i], mid = ms[i], so = A.src(sid), mo = A.mdl(mid);
    lin.push(sid ? <Sel key={'s' + i} id={sid} cls="c" tip={so ? A.esc(so.type + ' · ' + (so.system || '')) : ''}>{sid + ' ' + (so ? so.name : '?')}</Sel> : <div key={'s' + i} />);
    lin.push(<div key={'a' + i} className="ar">{i === 0 ? '→' : ''}</div>);
    lin.push(mid ? <Sel key={'m' + i} id={mid} cls="c" tip={mo ? A.esc(mo.provider + ' · ' + mo.hosting + ' · ' + mo.jurisdiction) : ''}>{mid + ' ' + (mo ? mo.name : '?')}</Sel> : <div key={'m' + i} />);
  }
  const ad = A.attestDue(d), att = d.attestation || {};
  const obs = A.OBL().map((o: Any) => ({ o, r: A.obStatus(o, d) })).filter((x: Any) => x.r.s !== 'na');
  return (
    <div className="dz">
      <Head kind="Deployment" id={d.id} name={d.name}>
        <TierLabel t={d.tier} d={d} /><span className="pill">{statusText(A, d.status, d)}</span>
        {f.active ? (f.gapCount ? <span className="pill warn">{A.plural(f.gapCount, 'gap')}</span> : <span className="pill ok">✓ controls</span>) : null}
        {f.active ? <span className={'pill' + (f.aboveAppetite ? ' warn' : '')}>R{f.residual}</span> : null}
      </Head>
      {f.findingsCount ? <Sec n="!" title="Findings">{f.findings.map((x: Any) => <div key={x.rule.id} className="fnd"><SevTag s={x.rule.severity} /> <b>{x.rule.id}</b> {x.rule.title}<div className="mono-muted">{(x.rule.ref || '') + (x.trace.length ? ' · ' + x.trace.join('; ') : '')}</div></div>)}</Sec> : null}
      <Sec n="1" title="Identification"><Kv rows={[['Purpose', d.purpose || 'Not recorded'], ['Owner', d.owner || 'Unassigned'], ['Unit', d.bu], ['Executive', (DB.meta.unitExecutives || {})[d.bu] || 'None named'],
        ['Role', A.shown(d, 'role', d.role)], ['Audience', A.shown(d, 'audience', d.audience)], ['Users', (+d.users || 0).toLocaleString('en-US')],
        ['Oversight', <>{A.shown(d, 'oversight', d.oversight)}{f.oversightOutOfPolicy ? <> {bad('outside policy')}</> : null}</>]]} /></Sec>
      <Sec n="2" title="Classification"><Kv rows={[['Risk tier', <><TierLabel t={d.tier} d={d} /> {muted((A.TIERS[d.tier] || A.TIERS.X).long)}</>], ['Rationale', d.tierRationale || 'Not recorded'],
        ['Data class', A.SENS[f.sensitivity]], ['Categories', f.categories.join(', ') || 'None recorded'], ['Source types', f.sourceTypes.join(', ') || 'None']]} /></Sec>
      <Sec n="3" title="Risk score">
        <div className="scorebar"><div className="rb big"><i className={f.aboveAppetite ? 'hi' : ''} style={{ width: (f.active ? f.residual : 0) + '%' }} /><b style={{ left: f.inherent + '%' }} /><u style={{ left: DB.meta.appetite + '%' }} /></div>
          <div className="mono-muted">{'Inherent ' + f.inherent + ' · controls remove ' + Math.round(sc.mit * 100) + '% · residual ' + (f.active ? f.residual : 'n/a') + ' · appetite ' + DB.meta.appetite}</div></div>
        <table className="fx"><tbody><tr><td>T tier</td><td>{sc.T}</td><td>S sensitivity</td><td>{sc.S}</td><td>A audience</td><td>{sc.A}</td></tr><tr><td>U scale</td><td>{sc.U.toFixed(2)}</td><td>O autonomy</td><td>{sc.O}</td><td>E boundary</td><td>{sc.E}</td></tr></tbody></table>
        <div className="rule-note">raw {sc.raw.toFixed(1)}; method on Sheet 03.</div></Sec>
      <Sec n="4" title="Lineage"><div className="lin">{lin}</div></Sec>
      <Sec n="5" title="Controls and evidence"><div className="ctl ctl4">{A.CONTROLS.map((ct: Any) => {
        const k = ct[0], rq = req.indexOf(k) >= 0, ticked = !!c[k], ex = A.expired(d, k), has = ticked && !ex, since = d.gapSince && d.gapSince[k], e = A.evOf(d, k), xp = A.evExpiry(d, k);
        const mark = has ? <span className="m good">{'✓'}</span> : ex ? <span className="m bad" title="Evidence expired">{'⧖'}</span> : rq && f.active ? <span className="m bad">{'✗'}</span> : <span className="m mono-muted">{'·'}</span>;
        const evTxt = e && (e.ref || e.date) ? A.trunc(e.ref || '', 34) + (e.date ? ' · ' + e.date : '') + (e.reviewer ? ' · ' + e.reviewer : '') : ticked ? muted('no evidence recorded') : '';
        const xpTxt = xp ? (ex ? bad('expired ' + A.iso(xp)) : A.daysBetween(A.TODAY, xp) <= 90 ? <span className="warnc">{'expires ' + A.iso(xp)}</span> : muted('to ' + A.iso(xp))) : '';
        return [<span key={k + 'm'}>{mark}</span>,
          <span key={k + 'n'} className={rq && !has && f.active ? 'bad' : undefined}>{ct[1]}{rq && !has && f.active && since ? <> {muted('open ' + A.plural(A.daysBetween(A.parseD(since), A.TODAY), 'day'))}</> : null}
            {evTxt ? <><br /><span className="evl" data-tip={e && e.ref ? A.esc(e.ref) : undefined}>{evTxt}</span></> : null}</span>,
          <span key={k + 's'} className="s">{rq ? 'Required' : 'Optional'}{xpTxt ? <><br />{xpTxt}</> : null}</span>];
      })}</div>
        <div className="rule-note">{d.tier === 'U' ? 'Prohibited tier: no control set makes this permissible.' : 'Required set follows tier ' + d.tier + (f.personal ? ', personal data in scope' : '') + (A.allInHouse(d) ? ', in-house models only' : '') + '.'}</div></Sec>
      <Sec n="A" title="Owner attestation"><Kv rows={[['Last attested', att.date ? A.fmtD(att.date) + (att.by ? ' by ' + att.by : '') : bad('Never')],
        ['Next due', ad ? <span className={ad < A.TODAY && f.active ? 'bad' : ''}>{A.fmtDate(ad)}</span> : 'Now'], ['Cadence', A.plural(+(DB.meta.attestationMonths || 6), 'month')]]} />
        {print ? null : <div className="acts"><Btn cls="sm" onClick={() => openForm('attest', d.id)}>Record attestation</Btn></div>}</Sec>
      {d.classification && d.classification.tier ? <Sec n="C" title="Guided classification"><Kv rows={[['Suggested tier', <><TierLabel t={d.classification.tier} />{d.classification.tier !== d.tier ? <> {bad('differs from recorded tier')}</> : null}</>],
        ['Answered', A.fmtD(d.classification.date) + (d.classification.by ? ' by ' + d.classification.by : '')], ['Basis', d.classification.rationale || '']]} /></Sec> : null}
      {obs.length ? <Sec n="6" title="Obligations"><div className="obl">{obs.map((x: Any) => [
        <span key={x.o.id + 'g'} className={'hc ob-' + x.r.s + (x.r.fut ? ' fut' : '')}>{A.OB_GLYPH[x.r.s]}</span>, <span key={x.o.id + 'n'}>{x.o.fw + ' ' + x.o.short}</span>,
        <span key={x.o.id + 'l'} className="mono-muted">{x.o.label + (x.r.fut ? ' · from ' + A.fmtD(x.r.from) : '')}</span>])}</div></Sec> : null}
      <Sec n="7" title="Review"><Kv rows={[['Last review', A.fmtD(d.lastReview)], ['Scheduled', A.fmtD(d.nextReview)], ['Cadence', A.plural(r.cad, 'month') + ' for tier ' + d.tier],
        ['Due', <><span className={A.overdue(d) ? 'bad' : ''}>{A.fmtDate(r.eff) + (r.days != null && f.active ? (r.days < 0 ? ' · ' + A.plural(-r.days, 'day') + ' overdue' : ' · in ' + A.plural(r.days, 'day')) : '')}</span>{r.beyond ? <><br />{bad('Scheduled date runs past cadence')}</> : null}</>]]} /></Sec>
      <Sec n="8" title="Incidents">{d.incidents.length ? d.incidents.map((x: Any, i: number) => <div key={i} className="inc"><b>{A.fmtD(x.date)}</b> · {x.severity || ''}<br />{x.summary}</div>) : <p className="mono-muted">None recorded.</p>}</Sec>
      {d.notes ? <Sec n="9" title="Notes"><p>{d.notes}</p></Sec> : null}
    </div>);
}

function BlastKv({ sc, last }: { sc: Any; last: [string, string] }) {
  const { A } = useAA();
  return <Kv rows={[['Deployments', String(sc.hit.length)], ['Stop entirely', <span className={sc.sole.length ? 'bad' : ''}>{sc.sole.length}</span>],
    ['Users', A.sum(sc.hit.map((d: Any) => +d.users || 0)).toLocaleString('en-US')], last]} />;
}

function SrcDossier({ s }: { s: Any }) {
  const { A } = useAA();
  const ds = A.DB.deployments.filter((d: Any) => d.sources.indexOf(s.id) >= 0), sc = A.scenario({ k: 'src', id: s.id });
  const ms = A.uniq([].concat(...ds.map((d: Any) => d.models))).map(A.mdl).filter(Boolean), ext = ms.filter((m: Any) => m.external);
  return (
    <div className="dz">
      <Head kind="Data source" id={s.id} name={s.name}>
        <span className="pill">{A.shown(s, 'type', s.type)}</span><span className={'pill' + (s.classification === 'Regulated' ? ' warn' : '')}>{A.shown(s, 'classification', s.classification)}</span>
        {(s.categories || []).map((c: string) => <span key={c} className="pill">{c}</span>)}
      </Head>
      <Sec n="1" title="Record"><Kv rows={[['Type', A.shown(s, 'type', s.type)], ['System', s.system || ''], ['Owner', s.owner || 'Not recorded'], ['Classification', A.shown(s, 'classification', s.classification)],
        ['Categories', (s.categories || []).join(', ') || 'None'], ['Residency', s.residency || 'Not recorded'],
        s.derivedFrom && s.derivedFrom.length ? ['Derived from', <>{s.derivedFrom.map((x: string, i: number) => <span key={x}>{i ? <br /> : null}<Ref id={x} /></span>)}</>] : null, s.notes ? ['Notes', s.notes] : null]} /></Sec>
      <Sec n="2" title="Blast radius"><BlastKv sc={sc} last={['Units', String(A.uniq(sc.hit.map((d: Any) => d.bu)).length)]} /></Sec>
      <Sec n="3" title="Feeds">{ds.length ? ds.map((d: Any) => <div key={d.id}><TierChip t={d.tier} /> <Ref id={d.id} /></div>) : <p className="mono-muted">No deployments.</p>}</Sec>
      <Sec n="4" title="Reaches models">{ms.length ? ms.map((m: Any) => <div key={m.id}><Ref id={m.id} />{m.external ? <> {muted('EXT · ' + m.jurisdiction)}</> : <> <span className="good">INT</span></>}</div>) : <p className="mono-muted">None.</p>}
        {ext.length && (s.categories || []).length ? <div className="rule-note bad">{s.categories.join(', ') + ' leaves the boundary through ' + A.plural(A.uniq(ext.map((m: Any) => m.provider)).length, 'external provider') + '.'}</div> : null}</Sec>
    </div>);
}

function MdlDossier({ m }: { m: Any }) {
  const { A } = useAA();
  const ds = A.DB.deployments.filter((d: Any) => d.models.indexOf(m.id) >= 0), sc = A.scenario({ k: 'mdl', id: m.id });
  const yn = (v: Any) => v === true ? 'In place' : v === false ? bad('None') : 'Not applicable';
  const srcs: string[] = A.uniq([].concat(...ds.map((d: Any) => d.sources)));
  return (
    <div className="dz">
      <Head kind="Model" id={m.id} name={m.name}>
        <span className="pill">{m.kind || ''}</span><span className="pill">{A.shown(m, 'hosting', m.hosting || '')}</span><span className="pill">{m.external ? 'External' : 'Internal'}</span>
        {m.trainsOnData !== 'No' && m.external ? <span className="pill warn">Training use: {m.trainsOnData}</span> : null}
      </Head>
      <Sec n="1" title="Record"><Kv rows={[['Provider', m.provider || ''], ['Kind', m.kind || ''], ['Hosting', A.shown(m, 'hosting', m.hosting || '')], ['Boundary', m.external ? 'Outside the organisation' : 'Inside the organisation'],
        ['Region', m.region || 'Not recorded'], ['Jurisdiction', m.jurisdiction], ['DPA', yn(m.dpa)], ['BAA', yn(m.baa)], ['Trains on inputs', <span className={m.trainsOnData === 'No' ? '' : 'bad'}>{m.trainsOnData}</span>],
        ['Retention', m.retention || 'Not recorded'], ['Contract', m.contractRef || 'Not recorded']]} /></Sec>
      <Sec n="2" title="Blast radius"><BlastKv sc={sc} last={['High or prohibited', String(sc.hit.filter((d: Any) => d.tier === 'H' || d.tier === 'U').length)]} /></Sec>
      <Sec n="3" title="Serves">{ds.length ? ds.map((d: Any) => <div key={d.id}><TierChip t={d.tier} /> <Ref id={d.id} /></div>) : <p className="mono-muted">No deployments.</p>}</Sec>
      <Sec n="4" title="Receives data from">{srcs.length ? srcs.map(x => { const o = A.src(x); return <div key={x}><Ref id={x} /> {muted(o ? o.classification + (o.categories && o.categories.length ? ' · ' + o.categories.join(', ') : '') : '')}</div>; }) : <p className="mono-muted">None.</p>}</Sec>
    </div>);
}
