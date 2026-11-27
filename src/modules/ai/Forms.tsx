// The AI Deployment Atlas's entry forms (web/js/06-dossier.js), in React: deployment,
// data source and model, and the owner attestation. The atlas's own helpers run on
// the drawn form, as in the original: list fields that take a new option inline,
// filters over long pick lists, incident rows and the guided classification panel.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal } from '../app/Forms';
import { useAA, type Any } from './ui';

const OWN = 'own:', ADDOPT = '__add__';

function Fld({ label, wide, hint, children }: { label: string; wide?: boolean; hint?: string; children: ReactNode }) {
  return <label className={'fl' + (wide ? ' wide' : '')}><span>{label}{hint ? <> <em>{hint}</em></> : null}</span>{children}</label>;
}
function Inp({ name, val, type, ...rest }: { name: string; val: Any; type?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <input name={name} type={type || 'text'} defaultValue={val == null ? '' : val} {...rest} />;
}
function Sel({ name, opts, val, ...rest }: { name: string; opts: Any[]; val: Any } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select name={name} defaultValue={val == null ? '' : String(val)} {...rest}>{opts.map((o, i) => { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return <option key={i} value={v}>{l}</option>; })}</select>;
}
const Txt = ({ name, val, rows }: { name: string; val: Any; rows?: number }) => <textarea name={name} rows={rows || 3} defaultValue={val || ''} />;
/** checks; labels may carry an <em> note, as the original's item labels */
function Checks({ name, items, vals }: { name: string; items: [string, ReactNode][]; vals: string[] }) {
  return <div className="cks">{items.map(it => <label key={it[0]} className="ck"><input type="checkbox" name={name} value={it[0]} defaultChecked={vals.indexOf(it[0]) >= 0} /> <span>{it[1]}</span></label>)}</div>;
}
const lab = (a: string, b: string) => <>{a} <em>{b}</em></>;

/** lsel: a list field with the register's own values and "Add a new option…" */
function LSel({ k, o }: { k: string; o: Any }) {
  const { A } = useAA();
  const L = A.LIST_DEF[k], f = L.field, own = o.labels && o.labels[f];
  const opts = L.base().map((b: string) => [b, L.show ? L.show(b) : b])
    .concat(A.customsOf(A.DB.meta.lists, k).map((c: Any) => [OWN + c.value, c.value + '  (counts as ' + A.listBaseShow(k, c.as) + ')']))
    .concat([[ADDOPT, 'Add a new option…']]);
  return <Sel name={f} opts={opts} val={own ? OWN + own : o[f]} data-list={k} />;
}
/** fsel: a free list (jurisdiction, incident severity) */
function FSel({ name, k, val }: { name: string; k: string; val: string }) {
  const { A } = useAA();
  const all = A.FREE_LISTS[k].base().concat(A.customsOf(A.DB.meta.lists, k).map((c: Any) => c.value));
  if (val && all.indexOf(val) < 0) all.push(val);
  return <Sel name={name} opts={all.concat([[ADDOPT, 'Add a new option…']])} val={val} data-free={k} />;
}

function EvidenceTable({ o }: { o: Any }) {
  const { A } = useAA();
  const val = A.DB.meta.evidenceValidityMonths || {};
  return (
    <table className="evt"><thead><tr><th>In place</th><th>Control</th><th>Evidence reference</th><th>Dated</th><th>Reviewer</th><th>Expires</th></tr></thead>
      <tbody>{A.CONTROLS.map((c: Any) => {
        const k = c[0], e = (o.evidence || {})[k] || {}, auto = e.date && !e.expires && val[k] ? A.iso(A.addMonths(e.date, +val[k])) : '';
        return <tr key={k}><td><input type="checkbox" name="controls" value={k} defaultChecked={!!o.controls[k]} /></td><td>{c[1]}</td>
          <td><Inp name={'ev_ref_' + k} val={e.ref} placeholder="Link, path or document ID" /></td><td><Inp name={'ev_date_' + k} val={e.date} type="date" /></td>
          <td><Inp name={'ev_rev_' + k} val={e.reviewer} /></td><td><Inp name={'ev_exp_' + k} val={e.expires} type="date" title={auto ? 'Defaults to ' + auto + ' from the validity setting' : ''} /></td></tr>;
      })}</tbody></table>);
}

export function RecordForm({ kind, id, close }: { kind: string; id: string | null; close(): void }) {
  if (kind === 'attest') return <AttestForm id={id!} close={close} />;
  return <EntryForm kind={kind} id={id} close={close} />;
}

function EntryForm({ kind, id, close }: { kind: string; id: string | null; close(): void }) {
  const { A, st, changed } = useAA();
  const { DB } = A;
  const box = useRef<HTMLDivElement>(null), form = useRef<HTMLFormElement>(null), ferr = useRef<HTMLDivElement>(null), incs = useRef<HTMLDivElement>(null), del = useRef<HTMLButtonElement>(null);
  const snap = useRef('');
  const isNew = !id;
  const [o] = useState<Any>(() => {
    if (kind === 'dep') return isNew ? { id: A.nextId(DB.deployments, 'DEP-', 3), name: '', bu: st.bu || DB.businessUnits[0] || '', owner: '', purpose: '', status: 'proposed', tier: 'X', tierRationale: '', role: 'Deployer', oversight: 'Human in the loop', audience: 'Internal', users: 0, sources: [], models: [], controls: {}, lastReview: '', nextReview: '', incidents: [], notes: '' } : A.clone(A.dep(id));
    if (kind === 'src') return isNew ? { id: A.nextId(DB.sources, 'DS-', 2), name: '', system: '', type: 'Application', classification: 'Internal', categories: [], owner: '', residency: 'US', derivedFrom: [], notes: '' } : A.clone(A.src(id));
    return isNew ? { id: A.nextId(DB.models, 'MD-', 2), name: '', provider: '', kind: 'Foundation LLM', hosting: 'Cloud managed', external: true, region: '', jurisdiction: 'US', dpa: true, baa: null, trainsOnData: 'No', retention: '', contractRef: '' } : A.clone(A.mdl(id));
  });
  const title = isNew ? (kind === 'dep' ? 'New deployment' : kind === 'src' ? 'New data source' : 'New model') : 'Edit ' + o.id;
  const setErr = (t: string) => { if (ferr.current) ferr.current.textContent = t; };

  // the atlas's own wiring on the drawn form, once
  useEffect(() => {
    const m = box.current!;
    if (incs.current) incs.current.innerHTML = (o.incidents || []).map(A.incRow).join('');
    A.bindPickers(m); A.bindListFields(m);
    (m.querySelector('input[name=name]') as HTMLInputElement | null)?.focus();
    snap.current = A.formSnap();
    const rm = (e: MouseEvent) => { const r = (e.target as Element).closest('[data-rminc]'); if (r && r.parentNode) (r.parentNode as Element).remove(); };
    m.addEventListener('click', rm);
    return () => m.removeEventListener('click', rm);
  }, []);

  /* Escape, Cancel or a click outside: close straight away if nothing changed, otherwise ask */
  const leave = () => {
    if (A.formSnap() === snap.current) { close(); return; }
    const fe = ferr.current; if (!fe) { close(); return; }
    const d0 = fe.querySelector('#fdisc') as HTMLButtonElement | null; if (d0) { d0.focus(); return; }
    fe.innerHTML = '<span class="bad">Discard the changes in this form?</span> <button class="btn sm" type="button" id="fkeep">Keep editing</button> <button class="btn sm danger" type="button" id="fdisc">Discard</button>';
    (fe.querySelector('#fkeep') as HTMLButtonElement).addEventListener('click', () => { fe.innerHTML = ''; });
    (fe.querySelector('#fdisc') as HTMLButtonElement).addEventListener('click', close);
    (fe.querySelector('#fkeep') as HTMLButtonElement).focus();
  };
  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as Element).closest('.adder')) { e.preventDefault(); e.stopPropagation(); leave(); } };
  const outside = (e: React.MouseEvent) => { if ((e.target as Element).id === 'modal') leave(); };

  const remove = () => {
    const b = del.current!;
    if (b.getAttribute('data-armed')) {
      if (kind === 'dep') DB.deployments = DB.deployments.filter((d: Any) => d.id !== id);
      else if (kind === 'src') { DB.sources = DB.sources.filter((s: Any) => s.id !== id); DB.deployments.forEach((d: Any) => { d.sources = d.sources.filter((x: string) => x !== id); }); DB.sources.forEach((s: Any) => { if (s.derivedFrom) s.derivedFrom = s.derivedFrom.filter((x: string) => x !== id); }); }
      else { DB.models = DB.models.filter((m: Any) => m.id !== id); DB.deployments.forEach((d: Any) => { d.models = d.models.filter((x: string) => x !== id); }); }
      close(); st.sel = null; changed(); return;
    }
    b.setAttribute('data-armed', '1'); b.textContent = 'Confirm delete';
    const refs = kind === 'dep' ? 0 : DB.deployments.filter((d: Any) => (kind === 'src' ? d.sources : d.models).indexOf(id) >= 0).length;
    if (refs) setErr('Deleting removes this from ' + A.plural(refs, 'deployment') + '.');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const fm = form.current!, v = A.formVals(fm), err: string[] = [];
    const nid = (v.id || '').trim(), name = (v.name || '').trim();
    if (!nid) err.push('ID is required.');
    if (!name) err.push('Name is required.');
    if (nid && (isNew || nid !== id) && A.kindOf(nid)) err.push('ID ' + nid + ' is already in use.');
    if (err.length) { setErr(err.join(' ')); return; }
    if (kind === 'dep') {
      const bu = (v.bu || '').trim() || 'Unassigned unit';
      if (DB.businessUnits.indexOf(bu) < 0) DB.businessUnits.push(bu);
      const ctl: Any = {}, evd: Any = {};
      A.CONTROLS.forEach((c: Any) => {
        const k = c[0]; if ((v.controls || []).indexOf(k) >= 0) ctl[k] = true;
        const ev: Any = { ref: (v['ev_ref_' + k] || '').trim(), date: v['ev_date_' + k] || '', reviewer: (v['ev_rev_' + k] || '').trim(), expires: v['ev_exp_' + k] || '' };
        Object.keys(ev).forEach(x => { if (!ev[x]) delete ev[x]; }); if (Object.keys(ev).length) evd[k] = ev;
      });
      let cls = null; try { cls = v.classification ? JSON.parse(v.classification) : null; } catch { cls = null; }
      const inc = Array.from(fm.querySelectorAll('.incrow')).map(r => ({ date: (r.querySelector('[name=incDate]') as HTMLInputElement).value, severity: (r.querySelector('[name=incSev]') as HTMLSelectElement).value, summary: (r.querySelector('[name=incSum]') as HTMLInputElement).value.trim() })).filter(x => x.summary);
      const d = Object.assign({}, o, { id: nid, name, bu, owner: v.owner.trim(), purpose: v.purpose.trim(), status: v.status, tier: v.tier, role: v.role, oversight: v.oversight, audience: v.audience, users: Math.max(0, parseInt(v.users, 10) || 0),
        tierRationale: v.tierRationale.trim(), sources: A.keepOrder(o.sources, v.sources || []), models: A.keepOrder(o.models, v.models || []), controls: ctl, evidence: evd, classification: cls || undefined,
        lastReview: v.lastReview, nextReview: v.nextReview, notes: v.notes.trim(), incidents: inc });
      d.gapSince = d.gapSince || {};
      A.upsert(DB.deployments, isNew ? null : id, A.takeListVals(d, 'dep'));
    } else if (kind === 'src') {
      const s = Object.assign({}, o, { id: nid, name, system: v.system.trim(), type: v.type, classification: v.classification, owner: v.owner.trim(), residency: v.residency, categories: v.categories || [], derivedFrom: v.derivedFrom || [], notes: v.notes.trim() });
      if (!s.derivedFrom.length) delete s.derivedFrom; if (!s.notes) delete s.notes;
      A.upsert(DB.sources, isNew ? null : id, A.takeListVals(s, 'src'));
      if (!isNew && nid !== id) A.renameRef('sources', id, nid);
    } else {
      const tri = (x: string) => x === 'true' ? true : x === 'false' ? false : null;
      const m = Object.assign({}, o, { id: nid, name, provider: v.provider.trim(), kind: v.kind.trim(), hosting: v.hosting, external: v.external === 'true', region: v.region.trim(), jurisdiction: v.jurisdiction, dpa: tri(v.dpa), baa: tri(v.baa), trainsOnData: v.trainsOnData, retention: v.retention.trim(), contractRef: v.contractRef.trim() });
      A.upsert(DB.models, isNew ? null : id, A.takeListVals(m, 'mdl'));
      if (!isNew && nid !== id) A.renameRef('models', id, nid);
    }
    A.applyLists(DB);
    close(); st.sel = nid; changed();
  };

  let body: ReactNode;
  if (kind === 'dep') {
    const shownCls = (s: Any) => A.shown(s, 'classification', s.classification);
    body = <div className="fg">
      <Fld label="ID"><Inp name="id" val={o.id} /></Fld><Fld label="Name" wide><Inp name="name" val={o.name} required /></Fld>
      <Fld label="Business unit" hint="type a new one to add it"><Inp name="bu" val={o.bu} list="dl-bu" /><datalist id="dl-bu">{DB.businessUnits.map((b: string) => <option key={b} value={b} />)}</datalist></Fld>
      <Fld label="Owner"><Inp name="owner" val={o.owner} /></Fld><Fld label="Purpose" wide><Txt name="purpose" val={o.purpose} rows={2} /></Fld>
      <Fld label="Status"><LSel k="status" o={o} /></Fld><Fld label="Risk tier"><LSel k="tier" o={o} /></Fld>
      <Fld label="Role"><LSel k="role" o={o} /></Fld><Fld label="Oversight"><LSel k="oversight" o={o} /></Fld>
      <Fld label="Audience"><LSel k="audience" o={o} /></Fld><Fld label="Users"><Inp name="users" val={o.users} type="number" min="0" /></Fld>
      <Fld label="Tier rationale" wide><Txt name="tierRationale" val={o.tierRationale} rows={2} /></Fld>
      <Fld label="Data sources" wide><Checks name="sources" items={DB.sources.map((s: Any) => [s.id, lab(s.id + ' ' + s.name, shownCls(s))])} vals={o.sources} /></Fld>
      <Fld label="Models" wide><Checks name="models" items={DB.models.map((m: Any) => [m.id, lab(m.id + ' ' + m.name, m.provider)])} vals={o.models} /></Fld>
      <div className="fl wide"><span>Controls and evidence <em>evidence expires on the date given, or after the validity set in Settings</em></span><EvidenceTable o={o} /></div>
      <div className="fl wide"><span>Guided classification <em>answers suggest a tier and write the rationale</em></span>
        <button className="btn sm" type="button" id="clsOpen" onClick={() => A.openClassify()}>{o.classification && o.classification.tier ? 'Review classification answers' : 'Classify with questions'}</button>
        <input type="hidden" name="classification" defaultValue={o.classification ? JSON.stringify(o.classification) : ''} /><div id="clsPanel" hidden /></div>
      <Fld label="Last review"><Inp name="lastReview" val={o.lastReview} type="date" /></Fld><Fld label="Next review"><Inp name="nextReview" val={o.nextReview} type="date" /></Fld>
      <Fld label="Notes" wide><Txt name="notes" val={o.notes} rows={2} /></Fld>
      <div className="fl wide"><span>Incidents</span><div id="incs" ref={incs} />
        <button className="btn sm" type="button" id="addinc" onClick={() => incs.current?.insertAdjacentHTML('beforeend', A.incRow({ date: A.isoToday(), severity: 'Low', summary: '' }))}>+ Incident</button></div>
    </div>;
  } else if (kind === 'src') {
    const cats: [string, ReactNode][] = A.CATS.map((c: string) => [c, c]).concat(A.customsOf(DB.meta.lists, 'category').map((c: Any) => [c.value, lab(c.value, c.as ? 'counts as ' + c.as : 'no special handling')]));
    body = <div className="fg">
      <Fld label="ID"><Inp name="id" val={o.id} /></Fld><Fld label="Name" wide><Inp name="name" val={o.name} required /></Fld><Fld label="System"><Inp name="system" val={o.system} /></Fld>
      <Fld label="Type"><LSel k="srcType" o={o} /></Fld><Fld label="Classification"><LSel k="classification" o={o} /></Fld>
      <Fld label="Owner"><Inp name="owner" val={o.owner} /></Fld><Fld label="Residency"><FSel name="residency" k="jurisdiction" val={o.residency || 'US'} /></Fld>
      <Fld label="Data categories" wide><Checks name="categories" items={cats} vals={o.categories || []} /><button className="btn sm" type="button" data-addcat="1">+ Category</button></Fld>
      <Fld label="Derived from" wide hint="for indexes, extracts and copies"><Checks name="derivedFrom" items={DB.sources.filter((s: Any) => s.id !== o.id).map((s: Any) => [s.id, s.id + ' ' + s.name])} vals={o.derivedFrom || []} /></Fld>
      <Fld label="Notes" wide><Txt name="notes" val={o.notes} rows={2} /></Fld>
    </div>;
  } else {
    const provs = A.providers(), kinds = A.uniq(['Foundation LLM', 'Embedded assistant', 'Code model', 'Speech to text', 'Embedded vendor AI', 'Gradient-boosted classifier'].concat(DB.models.map((m: Any) => m.kind).filter(Boolean)));
    const tri: Any[] = [['true', 'In place'], ['false', 'None'], ['null', 'Not applicable']], tv = (x: Any) => x === true ? 'true' : x === false ? 'false' : 'null';
    body = <div className="fg">
      <Fld label="ID"><Inp name="id" val={o.id} /></Fld><Fld label="Name" wide><Inp name="name" val={o.name} required /></Fld>
      <Fld label="Provider"><Inp name="provider" val={o.provider} list="dl-pv" /><datalist id="dl-pv">{provs.map((p: string) => <option key={p} value={p} />)}</datalist></Fld>
      <Fld label="Kind"><Inp name="kind" val={o.kind} list="dl-kd" /><datalist id="dl-kd">{kinds.map((p: string) => <option key={p} value={p} />)}</datalist></Fld>
      <Fld label="Hosting"><LSel k="hosting" o={o} /></Fld><Fld label="Boundary"><Sel name="external" opts={[['true', 'Outside the organisation'], ['false', 'Inside the organisation']]} val={String(o.external !== false)} /></Fld>
      <Fld label="Region"><Inp name="region" val={o.region} /></Fld><Fld label="Jurisdiction"><FSel name="jurisdiction" k="jurisdiction" val={o.jurisdiction} /></Fld>
      <Fld label="DPA"><Sel name="dpa" opts={tri} val={tv(o.dpa)} /></Fld><Fld label="BAA"><Sel name="baa" opts={tri} val={tv(o.baa)} /></Fld>
      <Fld label="Trains on inputs"><Sel name="trainsOnData" opts={['No', 'Yes', 'Unknown']} val={o.trainsOnData} /></Fld><Fld label="Retention"><Inp name="retention" val={o.retention} /></Fld>
      <Fld label="Contract reference"><Inp name="contractRef" val={o.contractRef} /></Fld>
    </div>;
  }
  return (
    <div id="modal" className="modal" onMouseDown={outside} onKeyDown={onKey}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label={title} ref={box}>
        <div className="mhd"><span className="sn">{kind === 'dep' ? 'DEPLOYMENT' : kind === 'src' ? 'DATA SOURCE' : 'MODEL'}</span><h3>{title}</h3></div>
        <form id="frm" noValidate ref={form} onSubmit={submit}>
          {body}
          <div className="ferr" id="ferr" ref={ferr} />
          <div className="macts">{isNew ? null : <button className="btn danger" type="button" id="fdel" ref={del} onClick={remove}>Delete</button>}
            <span className="tabsp" /><button className="btn" type="button" id="fcan" onClick={leave}>Cancel</button><button className="btn pri" type="submit">{isNew ? 'Add to register' : 'Apply changes'}</button></div>
        </form>
      </div>
    </div>);
}

function AttestForm({ id, close }: { id: string; close(): void }) {
  const { A, st, changed, flash } = useAA();
  const d = A.dep(id);
  const form = useRef<HTMLFormElement>(null);
  const [err, setErr] = useState('');
  if (!d) return null;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = A.formVals(form.current);
    if (!v.by.trim() || !v.date) { setErr('Name and date are required.'); return; }
    d.attestation = { by: v.by.trim(), date: v.date };
    close(); st.sel = d.id; changed(); flash('Attestation recorded as an unsaved change.');
  };
  return (
    <Modal sm>
      <div className="mhd"><span className="sn">ATTESTATION</span><h3>{d.id + ' ' + d.name}</h3></div>
      <form id="atf" ref={form} onSubmit={submit}>
        <p>The owner confirms this record is accurate: purpose, data sources, models, controls and evidence.</p>
        <div className="fg"><Fld label="Attested by" wide><Inp name="by" val={d.owner || ''} autoFocus /></Fld><Fld label="Date" wide><Inp name="date" val={A.isoToday()} type="date" /></Fld></div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" id="atCan" onClick={close}>Cancel</button><button className="btn pri" type="submit">Record</button></div>
      </form>
    </Modal>);
}
