// Sheet S, the AI Deployment Atlas's settings (web/js/10-settings.js), in React.
// The form is uncontrolled, as the original's, and read on Apply; the lists tables
// carry the original's markup so the atlas's own applyListTables reads them.
import { useRef, useState, type ReactNode } from 'react';
import { Modal } from '../app/Forms';
import { SheetHead, Tab, TierLabel, useAA, type Any } from './ui';

let rk = 0;
type Unit = { k: number; orig: string; name: string; exec: string; n: number; rm: string };

function Fld({ label, wide, hint, children }: { label: string; wide?: boolean; hint?: string; children: ReactNode }) {
  return <label className={'fl' + (wide ? ' wide' : '')}><span>{label}{hint ? <> <em>{hint}</em></> : null}</span>{children}</label>;
}
function Checks({ name, items, vals }: { name: string; items: [string, ReactNode][]; vals: string[] }) {
  return <div className="cks">{items.map(it => <label key={it[0]} className="ck"><input type="checkbox" name={name} value={it[0]} defaultChecked={vals.indexOf(it[0]) >= 0} /> <span>{it[1]}</span></label>)}</div>;
}

function ListRow({ k, c, free }: { k: string; c: Any; free: boolean }) {
  const { A } = useAA();
  const L = free ? A.FREE_LISTS[k] : A.LIST_DEF[k];
  return <tr data-orig={c.value || ''}><td><input type="text" name="lval" maxLength={80} defaultValue={c.value || ''} placeholder="New value" /></td>
    <td>{free ? null : <select name="las" aria-label="Counts as" defaultValue={c.as}>{k === 'category' ? <option value="">No special handling</option> : null}{L.base().map((b: string) => <option key={b} value={b}>{A.listBaseShow(k, b)}</option>)}</select>}</td>
    <td>{c.value ? <label className="ck"><input type="checkbox" name="lrm" /> Remove</label> : <span className="mono-muted">add</span>}</td></tr>;
}
function ListTable({ k, free }: { k: string; free: boolean }) {
  const { A } = useAA();
  const L = free ? A.FREE_LISTS[k] : A.LIST_DEF[k], cs = A.customsOf(A.DB.meta.lists, k);
  return <table className="t units lists" data-key={k} data-free={free ? 1 : 0}><caption><b>{L.name}</b> <span className="mono-muted">built in: {L.base().map((b: string) => A.listBaseShow(k, b)).join(', ')}</span></caption>
    <thead><tr><th>Your value</th><th>{free ? '' : 'Counts as'}</th><th></th></tr></thead>
    <tbody>{cs.map((c: Any) => <ListRow key={c.value} k={k} c={c} free={free} />)}<ListRow k={k} c={free ? { value: '' } : { value: '', as: L.dflt }} free={free} /></tbody></table>;
}

export function SettingsSheet() {
  const { A, st, changed, flash } = useAA();
  const { DB } = A, m = DB.meta, pol = m.oversightPolicy || {}, cad = m.reviewCadenceMonths || {};
  const form = useRef<HTMLFormElement>(null);
  const count = (u: string) => DB.deployments.filter((d: Any) => d.bu === u).length;
  const mkUnits = (): Unit[] => DB.businessUnits.map((u: string) => ({ k: rk++, orig: u, name: u, exec: (m.unitExecutives || {})[u] || '', n: count(u), rm: 'keep' }));
  const [gen, setGen] = useState(0);
  const [units, setUnits] = useState<Unit[]>(mkUnits);
  const [ev, setEv] = useState<Record<string, boolean>>(() => Object.fromEntries(A.TIER_ORDER.map((t: string) => [t, Array.isArray(pol[t])])));
  const [logo, setLogo] = useState<string>((m.brand || {}).logo || '');
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState<{ title: string; body: string; ok: string; run(): void } | null>(null);
  const reset = () => { setGen(g => g + 1); setUnits(mkUnits()); setEv(Object.fromEntries(A.TIER_ORDER.map((t: string) => [t, Array.isArray((A.DB.meta.oversightPolicy || {})[t])]))); setLogo((A.DB.meta.brand || {}).logo || ''); setErr(''); };
  const setU = (i: number, p: Partial<Unit>) => setUnits(us => us.map((u, j) => j === i ? { ...u, ...p } : u));
  const move = (i: number, d: number) => setUnits(us => { const j = i + d; if (j < 0 || j >= us.length) return us; const c = us.slice(); [c[i], c[j]] = [c[j], c[i]]; return c; });
  const pickLogo = (f: File | undefined) => {
    if (!f) return; if (f.size > 300 * 1024) { setErr('Logo is larger than 300 KB.'); return; }
    const r = new FileReader(); r.onload = () => { const url = String(r.result); if (url.length > 420000) { setErr('Logo is larger than 300 KB.'); return; } if (!A.safeLogo(url)) { setErr('Use a PNG, JPEG, GIF, WebP or SVG image file.'); return; } setLogo(url); }; r.readAsDataURL(f);
  };

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const f = form.current!, v = A.formVals(f), er: string[] = [];
    const num = (x: Any, lo: number, hi: number) => { const n = Number(x); return isFinite(n) && n >= lo && n <= hi ? n : null; };
    const ap = num(v.appetite, 0, 100), lim = num(v.ownerHighRiskLimit, 0, 999);
    if (ap === null) er.push('Risk appetite must be 0 to 100.');
    if (lim === null) er.push('High-risk limit must be 0 or more.');
    const cd: Record<string, number> = {}; A.TIER_ORDER.forEach((t: string) => { const c = num(v['cad_' + t], 1, 60); if (c === null) er.push('Cadence for tier ' + t + ' must be 1 to 60 months.'); cd[t] = Math.round(c || 12); });
    const rows = units.map(u => ({ orig: u.orig, name: u.name.trim(), exec: u.exec.trim(), rm: u.rm }));
    const kept = rows.filter(r => r.rm === 'keep');
    kept.forEach(r => { if (!r.name) er.push('Every kept unit needs a name.'); });
    const seen: Record<string, 1> = {}; kept.forEach(r => { const k = r.name.toLowerCase(); if (k && seen[k]) er.push('Unit "' + r.name + '" is listed twice.'); seen[k] = 1; });
    rows.forEach(r => { if (r.rm !== 'keep' && r.rm !== '__drop' && !kept.some(k => k.name === r.rm)) er.push('Pick a kept unit to move "' + (r.orig || r.name) + '" deployments into.'); });
    const am = num(v.attestationMonths, 1, 36); if (am === null) er.push('Attestation cadence must be 1 to 36 months.');
    const addList = (t: string) => String(t || '').split(',').map(A.cleanName).filter(Boolean);
    if (!er.length) A.applyListTables(f, er);
    if (er.length) { setErr(er.join(' ')); return; }
    const M = A.DB.meta;
    M.title = v.title.trim() || 'AI Deployment Atlas'; M.org = v.org.trim(); M.preparedBy = v.preparedBy.trim();
    M.appetite = Math.round(ap!); M.ownerHighRiskLimit = Math.round(lim!);
    M.jurisdictions = A.uniq((v.jurisdictions || []).concat(addList(v.jurAdd)));
    M.sector = { healthcareProvider: (v.sector || []).indexOf('healthcareProvider') >= 0, publicSector: (v.sector || []).indexOf('publicSector') >= 0 };
    M.sectors = A.uniq((v.sector || []).filter((x: string) => x.indexOf('own:') === 0).map((x: string) => x.slice(4)).concat(addList(v.secAdd)));
    M.reviewCadenceMonths = cd;
    const vm2: Record<string, number> = {}; A.CONTROLS.forEach((c: Any) => { const x = Number(v['val_' + c[0]]); if (isFinite(x) && x > 0) vm2[c[0]] = Math.round(x); }); M.evidenceValidityMonths = vm2;
    M.attestationMonths = Math.round(am!);
    M.brand = { name: (v.brandName || '').trim(), logo: A.safeLogo(logo || '') };
    const pl: Record<string, Any> = {}; A.TIER_ORDER.forEach((t: string) => { if (!ev[t]) { pl[t] = null; return; } pl[t] = A.OVERSIGHT.filter((_o: string, i: number) => (f.querySelector('input[name=pol_' + t + '_' + i + ']') as HTMLInputElement).checked); });
    M.oversightPolicy = pl;
    const map: Record<string, string> = {};
    rows.forEach(r => { if (!r.orig) return; if (r.rm === 'keep') map[r.orig] = r.name; else if (r.rm !== '__drop') map[r.orig] = (kept.filter(k => k.name === r.rm)[0] || {} as Any).name; });
    A.DB.deployments.forEach((d: Any) => { if (map[d.bu]) d.bu = map[d.bu]; });
    A.DB.businessUnits = kept.map(r => r.name);
    const ex: Record<string, string> = {}; kept.forEach(r => { if (r.exec) ex[r.name] = r.exec; }); M.unitExecutives = ex;
    if (st.bu && A.DB.businessUnits.indexOf(st.bu) < 0) st.bu = '';
    changed(); reset(); flash('Settings applied. Save a revision to keep them.');
  };

  const pk = DB.obligations || {}, defPk = A.DEFAULT_OBLIGATIONS;
  const newRules = A.DEFAULT_RULES.filter((r: Any) => !DB.rules.some((x: Any) => x.id === r.id));
  const vm = m.evidenceValidityMonths || {}, br = m.brand || {};
  const own = (m.jurisdictions || []).filter((j: string) => !A.JUR_OPTS.some((o: Any) => o[0] === j));
  const names = units.map(u => u.name.trim());
  return (
    <div className="page">
      <SheetHead n="S" title="Settings" lede="Register-wide settings. Apply writes them as unsaved changes, so they show on Sheet 11 and are kept when you save a revision." />
      <form id="setf" noValidate ref={form} onSubmit={apply} key={gen}>
        <div className="fig"><Tab n="S.1" title="Identification" cap="Printed in the title block and on every report." /><div className="fg sfg">
          <Fld label="Register title"><input name="title" type="text" defaultValue={m.title} /></Fld><Fld label="Organisation or client"><input name="org" type="text" defaultValue={m.org} /></Fld><Fld label="Prepared by"><input name="preparedBy" type="text" defaultValue={m.preparedBy} /></Fld></div></div>
        <div className="fig"><Tab n="S.2" title="Risk appetite and accountability" cap="Residual scores above the appetite raise rule R-13. Owners carrying more high or prohibited deployments than the limit are flagged on Sheet 09." /><div className="fg sfg">
          <Fld label="Risk appetite (0 to 100)"><input name="appetite" type="number" min={0} max={100} step={1} defaultValue={m.appetite} /></Fld><Fld label="High-risk limit per owner"><input name="ownerHighRiskLimit" type="number" min={0} step={1} defaultValue={m.ownerHighRiskLimit} /></Fld></div></div>
        <div className="fig"><Tab n="S.3" title="Jurisdictions and sector" cap="Drives which obligations apply on Sheet 07. The EU and Texas sets are modelled; US and UK are recorded for scope." /><div className="fg sfg">
          <Fld label="Jurisdictions in scope" wide><Checks name="jurisdictions" vals={m.jurisdictions || []} items={A.JUR_OPTS.map((j: Any) => [j[0], j[1]]).concat(own.map((j: string) => [j, <>{j} <em>your own; recorded, and usable in rules as "jurisdictions has {j}"</em></>]))} /></Fld>
          <Fld label="Add jurisdictions" hint="codes or names, comma separated, e.g. CA, US-CA, SG"><input name="jurAdd" type="text" defaultValue="" /></Fld>
          <Fld label="Sector" wide><Checks name="sector" vals={['healthcareProvider', 'publicSector'].filter(k => m.sector && m.sector[k]).concat((m.sectors || []).map((x: string) => 'own:' + x))}
            items={([['healthcareProvider', 'Health care provider (Texas TRAIGA disclosure applies)'], ['publicSector', 'Public body (Texas TRAIGA agency disclosure applies)']] as [string, ReactNode][]).concat((m.sectors || []).map((x: string) => ['own:' + x, <>{x} <em>your own; usable in rules as "sectors has {x}"</em></>]))} /></Fld>
          <Fld label="Add sectors" hint="comma separated, e.g. Financial services, Education"><input name="secAdd" type="text" defaultValue="" /></Fld></div></div>
        <div className="fig"><Tab n="S.4" title="Review cadence" cap="Months between reviews for each tier. A deployment is due at the earlier of its scheduled date and its last review plus this interval." /><div className="fg sfg cad">
          {A.TIER_ORDER.map((t: string) => <Fld key={t} label={t + ' · ' + A.TIERS[t].name}><input name={'cad_' + t} type="number" min={1} max={60} step={1} defaultValue={cad[t]} /></Fld>)}</div></div>
        <div className="fig"><Tab n="S.5" title="Oversight policy" cap="Which oversight levels each tier allows. Anything outside the ticks raises rule R-04 and shows hatched in Fig. 2.2. Untick Evaluate to leave a tier unchecked." />
          <table className="t opol"><thead><tr><th>Tier</th><th>Evaluate</th>{A.OVERSIGHT.map((o: string) => <th key={o}>{o}</th>)}</tr></thead>
            <tbody>{A.TIER_ORDER.map((t: string) => { const p = pol[t], has = Array.isArray(p); return <tr key={t}><td><TierLabel t={t} /></td><td><input type="checkbox" name={'pev_' + t} checked={!!ev[t]} onChange={e => setEv({ ...ev, [t]: e.target.checked })} /></td>
              {A.OVERSIGHT.map((o: string, i: number) => <td key={o}><input type="checkbox" name={'pol_' + t + '_' + i} defaultChecked={has && p.indexOf(o) >= 0} disabled={!ev[t]} /></td>)}</tr>; })}</tbody></table></div>
        <div className="fig"><Tab n="S.6a" title="Evidence validity and attestation" cap="Months a piece of evidence stays valid when no expiry date is entered, and how often owners must attest their records. Expired evidence makes its control a gap and raises R-16; an overdue attestation raises R-17." /><div className="fg sfg cad">
          {A.CONTROLS.map((c: Any) => <Fld key={c[0]} label={c[1]}><input name={'val_' + c[0]} type="number" min={0} max={120} step={1} placeholder="none" defaultValue={vm[c[0]] || ''} /></Fld>)}
          <Fld label="Attestation (months)"><input name="attestationMonths" type="number" min={1} max={36} step={1} defaultValue={m.attestationMonths} /></Fld></div></div>
        <div className="fig"><Tab n="S.6b" title="Report branding" cap="Shown on report covers. Colours stay with the atlas palette." /><div className="fg sfg">
          <Fld label="Prepared by (organisation)" wide><input name="brandName" type="text" defaultValue={br.name || ''} /></Fld>
          <div className="fl wide"><span>Logo <em>PNG, JPEG or SVG up to 300 KB</em></span><div className="logorow">{logo ? <img src={logo} alt="Logo" className="logoprev" /> : <span className="mono-muted">No logo</span>}
            <input type="file" id="logoFile" accept="image/png,image/jpeg,image/svg+xml" onChange={e => pickLogo(e.target.files?.[0])} />{logo ? <button className="btn sm" type="button" id="logoClear" onClick={() => setLogo('')}>Remove</button> : null}</div></div></div></div>
        <div className="fig"><Tab n="S.6c" title="Content packs" cap="The rule pack and the obligations pack are data kept with this register, so they can be edited in App. A and travel with exports." />
          <table className="t" style={{ maxWidth: 900 }}><tbody>
            <tr><td>Rule pack</td><td>{A.plural(DB.rules.length, 'rule')}</td><td>{newRules.length ? <><span className="warnc">{A.plural(newRules.length, 'new default rule')} available: {newRules.map((r: Any) => r.id).join(', ')}</span> <button className="btn sm" type="button" id="addRules" onClick={() => { A.DEFAULT_RULES.forEach((r: Any) => { if (!A.DB.rules.some((x: Any) => x.id === r.id)) A.DB.rules.push(A.clone(r)); }); changed(); flash('New default rules added as unsaved changes.'); }}>Add them</button></> : <span className="good">Up to date with the default pack</span>}</td></tr>
            <tr><td>Obligations pack</td><td>Version {pk.version || 'custom'}, as of {A.fmtD(pk.asOf)}, {A.plural(A.OBL().length, 'obligation')}</td><td>{(pk.version || '') < (defPk.version || '') ? <span className="warnc">Version {defPk.version} available</span> : <span className="good">Current</span>}{' '}
              <button className="btn sm" type="button" id="resetObl" onClick={() => setAsk({ title: 'Replace the obligations pack?', body: 'Any edits you made to obligations in App. A are replaced by the default pack ' + defPk.version + '.', ok: 'Replace', run: () => { A.DB.obligations = A.clone(A.DEFAULT_OBLIGATIONS); changed(); flash('Obligations pack replaced as an unsaved change.'); } })}>Replace with default pack {defPk.version}</button></td></tr></tbody></table></div>
        <div className="fig"><Tab n="S.6d" title="Lists and options" cap="Your own values for the form lists. Each one counts as a built-in value for scoring, rules and policy, and shows by its own name everywhere else. Renaming updates every record that uses it; removing it puts those records back on the built-in value. New values can also be added straight from a form." />
          {Object.keys(A.LIST_DEF).map(k => <ListTable key={k} k={k} free={false} />)}{Object.keys(A.FREE_LISTS).map(k => <ListTable key={k} k={k} free />)}</div>
        <div className="fig"><Tab n="S.6" title="Business units" cap="Order sets the grouping in Fig. 1.1. Renaming a unit moves its deployments with it. A unit that still has deployments can only be removed by moving them to another unit." />
          <table className="t units"><thead><tr><th style={{ width: '34%' }}>Unit</th><th style={{ width: '34%' }}>Accountable executive</th><th className="r">Deployments</th><th>Order</th><th>Remove</th></tr></thead>
            <tbody id="unitRows">{units.map((u, i) => <tr key={u.k} data-orig={u.orig} className={u.rm !== 'keep' ? 'off' : undefined}>
              <td><input type="text" name="uname" value={u.name} placeholder="Unit name" onChange={e => setU(i, { name: e.target.value })} /></td>
              <td><input type="text" name="uexec" value={u.exec} placeholder="Name or role" onChange={e => setU(i, { exec: e.target.value })} /></td><td className="r">{u.n}</td>
              <td className="nw"><button className="btn sm" type="button" data-umove="up" aria-label="Move up" onClick={() => move(i, -1)}>↑</button> <button className="btn sm" type="button" data-umove="down" aria-label="Move down" onClick={() => move(i, 1)}>↓</button></td>
              <td><select name="uremove" value={u.rm} onChange={e => setU(i, { rm: e.target.value })}><option value="keep">Keep</option>{u.n ? names.filter((x, j) => x && j !== i).map(x => <option key={x} value={x}>Move {u.n} to {x} and remove</option>) : <option value="__drop">Remove</option>}</select></td></tr>)}</tbody></table>
          <button className="btn sm" type="button" id="addUnit" onClick={() => setUnits(us => us.concat({ k: rk++, orig: '', name: '', exec: '', n: 0, rm: 'keep' }))}>+ Unit</button></div>
        <div className="ferr" id="serr">{err}</div>
        <div className="acts"><button className="btn pri" type="submit">Apply settings</button><button className="btn" type="button" id="setReset" onClick={reset}>Reset form</button></div>
      </form>
      <div className="fig" style={{ marginTop: 22 }}><Tab n="S.7" title="Start over" cap="Replace the register contents as unsaved changes. Nothing is lost until you save, and every saved revision stays in the history." />
        <div className="acts"><button className="btn danger" type="button" id="goBlank" onClick={() => setAsk({ title: 'Start a blank register?', body: 'Units, sources, models and deployments are cleared as unsaved changes. Settings and the rule pack stay.', ok: 'Start blank', run: () => {
          const keep = { meta: A.clone(A.DB.meta), rules: A.clone(A.DB.rules), history: A.DB.history }; keep.meta.unitExecutives = {};
          A.DB = A.normalise({ meta: keep.meta, businessUnits: [], sources: [], models: [], deployments: [], rules: keep.rules, history: keep.history });
          st.sel = null; st.impact = null; changed(); reset(); flash('Blank register loaded. Save a revision to keep it.');
        } })}>Start a blank register</button>
          <button className="btn" type="button" id="goSample" onClick={() => setAsk({ title: 'Load the sample register?', body: 'The current contents are replaced by the fictional sample organisation, as unsaved changes.', ok: 'Load sample', run: () => {
            const o = A.normalise(A.clone(A.SAMPLE)); o.history = A.DB.history; o.meta.revision = A.DB.meta.revision; A.DB = o; st.sel = null; st.impact = null; changed(); reset(); flash('Sample register loaded as unsaved changes.');
          } })}>Load the sample register</button></div>
        <p className="rule-note">A blank register keeps these settings and the rule pack, and clears units, sources, models and deployments.</p></div>
      {ask ? <Modal sm><div className="mhd"><h3>{ask.title}</h3></div><p>{ask.body}</p><div className="macts"><span className="tabsp" /><button className="btn" type="button" id="cbNo" onClick={() => setAsk(null)}>Cancel</button><button className="btn pri" type="button" id="cbOk" onClick={() => { const r = ask.run; setAsk(null); r(); }}>{ask.ok}</button></div></Modal> : null}
    </div>);
}
