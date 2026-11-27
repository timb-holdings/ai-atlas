// Sheet A, register data (web/js/07-store.js), Sheet 11, revisions (05-governance.js
// and 14-extras.js), and the passphrase dialog, for the AI Deployment Atlas.
// Saving, the history and the seal belong to the client: a save here saves the
// whole client as one sealed revision. Comparing two revisions reads each one's
// snapshot from the store and maps it to this atlas's register.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from '../../api';
import { DataSheet as KitData } from '../app/Store';
import { Btn, SheetHead, Tab, useAA, WEB, type Any } from './ui';

/** the passphrase dialog (passDialog): resolves with the passphrase, or null on cancel */
export function askPass(title: string, twice: boolean, run: (p: string) => Promise<void>, cancel?: () => void): void {
  const host = document.getElementById('ai') || document.body, div = document.createElement('div');
  host.appendChild(div);
  const root = createRoot(div);
  let ran = false;
  const done = () => { setTimeout(() => { root.unmount(); div.remove(); }); if (!ran) cancel?.(); };
  root.render(<PassDialog title={title} twice={twice} run={async p => { await run(p); ran = true; }} close={done} />);
}
function PassDialog({ title, twice, run, close }: { title: string; twice: boolean; run(p: string): Promise<void>; close(): void }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const p1 = useRef<HTMLInputElement>(null), p2 = useRef<HTMLInputElement>(null);
  useEffect(() => { p1.current?.focus(); }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = p1.current?.value || '', b = twice ? p2.current?.value || '' : a;
    if (twice && Array.from(a).length < 12) { setErr('At least 12 characters. A few unrelated words works well.'); return; }
    if (!a) { setErr('Enter the passphrase.'); return; }
    if (a !== b) { setErr('The two entries differ.'); return; }
    setBusy(true);
    try { await run(a); close(); } catch (er) { setBusy(false); setErr((er as Error)?.message || String(er)); }
  };
  return (
    <div id="modal" className="modal" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}><div className="mbox sm">
      <div className="mhd"><span className="sn">PASSPHRASE</span><h3>{title}</h3></div>
      <form id="pwf" onSubmit={submit}><div className="fg">
        <label className="fl wide"><span>Passphrase</span><input ref={p1} type="password" name="p1" autoComplete="new-password" minLength={twice ? 12 : 1} /></label>
        {twice ? <label className="fl wide"><span>Repeat passphrase</span><input ref={p2} type="password" name="p2" autoComplete="new-password" /></label> : null}</div>
        <p className="rule-note" style={{ padding: '0 16px' }}>{twice ? 'At least 12 characters. Nobody can recover the file without it, so keep it in your password manager.' : ''}</p>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" id="pwCan" onClick={close}>Cancel</button><button className="btn pri" type="submit" disabled={busy}>{busy ? 'Working…' : 'Continue'}</button></div>
      </form></div></div>);
}

function Schema() {
  const { A } = useAA();
  return (<dl>
    <dt>meta</dt><dd><code>title</code>, <code>org</code>, <code>preparedBy</code>, <code>appetite</code> (0 to 100), <code>jurisdictions</code> (US, US-TX, US-CO, EU, UK or your own codes), <code>sector</code> {'{healthcareProvider, publicSector}'}, <code>sectors[]</code> (your own), <code>lists</code> {'{list: [{value, as}]}'} (your own list values and the built-in value each counts as; lists: {Object.keys(A.LIST_DEF).concat(Object.keys(A.FREE_LISTS)).join(', ')}), <code>reviewCadenceMonths</code> {'{U,H,L,M,X}'}, <code>ownerHighRiskLimit</code>, <code>unitExecutives</code> {'{unit: name}'}, <code>oversightPolicy</code> {'{tier: [allowed oversight] or null}'}.</dd>
    <dt>businessUnits[]</dt><dd>Ordered list; sets grouping in Fig. 1.1.</dd>
    <dt>sources[]</dt><dd><code>id</code>, <code>name</code>, <code>system</code>, <code>type</code> ({A.SRC_TYPES.join(', ')}), <code>classification</code> ({A.SENS.join(', ')}), <code>categories[]</code> ({A.CATS.join(', ')}), <code>owner</code>, <code>residency</code>, <code>derivedFrom[]</code>, <code>notes</code>, <code>labels{'{}'}</code>.</dd>
    <dt>models[]</dt><dd><code>id</code>, <code>name</code>, <code>provider</code>, <code>kind</code>, <code>hosting</code>, <code>external</code>, <code>region</code>, <code>jurisdiction</code>, <code>dpa</code>, <code>baa</code> (true, false or null), <code>trainsOnData</code> (No, Yes, Unknown), <code>retention</code>, <code>contractRef</code>, <code>labels{'{}'}</code>.</dd>
    <dt>deployments[]</dt><dd><code>id</code>, <code>name</code>, <code>bu</code>, <code>owner</code>, <code>purpose</code>, <code>status</code>, <code>tier</code> (U, H, L, M, X), <code>tierRationale</code>, <code>role</code> ({A.ROLES.join(', ')}), <code>oversight</code> ({A.OVERSIGHT.join(', ')}), <code>users</code>, <code>audience</code>, <code>sources[]</code>, <code>models[]</code>, <code>controls{'{}'}</code>, <code>gapSince{'{}'}</code>, <code>lastReview</code>, <code>nextReview</code>, <code>incidents[]</code>, <code>notes</code>, <code>labels{'{}'}</code>.</dd>
    <dt>Own values</dt><dd>Any list field may hold a value of your own. On load it is kept as the record's <code>labels</code> entry and the field holds the built-in value it counts as (from <code>meta.lists</code>, or the list default if the value is new). Yes/no/unknown fields and rule severities stay fixed.</dd>
    <dt>rules[]</dt><dd><code>id</code>, <code>severity</code> ({A.SEV.join(', ')}), <code>title</code>, <code>ref</code>, <code>rationale</code>, <code>enabled</code>, <code>when</code>. A condition is <code>{'{"all":[...]}'}</code>, <code>{'{"any":[...]}'}</code>, <code>{'{"not":{...}}'}</code> or a test <code>{'{"fact":"tier","eq":"H"}'}</code> with eq, ne, in, nin, has, gte, lte, gt, lt or is.</dd>
    <dt>Facts</dt><dd>{A.factCatalogue().map((x: string, i: number) => <span key={x}>{i ? ' ' : ''}<code>{x}</code></span>)}</dd>
    <dt>Required controls</dt><dd>M: vendor. L: vendor, aia, logging, disclosure, ir. H: L plus card, eval. X: aia. Personal data adds dpia. In-house models only removes vendor. Gaps count on production, pilot and shadow.</dd>
  </dl>);
}

export function DataSheet() {
  const { A, st, changed } = useAA();
  const decode = (t: string) => new Promise<string | null>(res => {
    if (!A.isSealedText(t)) { res(t); return; }
    askPass('Open encrypted register', false, async p => { res(await A.decryptText(t, p)); }, () => res(null));
  });
  return <KitData schema={<Schema />} hint title="Choose an AI Deployment Atlas register" decode={decode}
    summary={D => A.plural(D.deployments.length, 'deployment') + ', ' + A.plural(D.sources.length, 'source') + ', ' + A.plural(D.models.length, 'model') + ', ' + A.plural(D.rules.length, 'rule')}
    acts={msg => <button className="btn" id="jrules" type="button" onClick={() => { A.DB.rules = A.clone(A.DEFAULT_RULES); st.draft = null; changed(); msg('ok', 'Rule pack reset to the ' + A.DEFAULT_RULES.length + ' default rules. Not yet saved.'); }}>Reset rule pack to default</button>} />;
}

/* the seal chain line (chainBadge), from the client's own seal */
function ChainLine() {
  const { A, history, desktop, flash } = useAA();
  const [chk, setChk] = useState<Any>(null);
  useEffect(() => { let on = true; api().Verify().then(r => { if (on) setChk(r); }).catch(() => { if (on) setChk(null); }); return () => { on = false; }; }, [history]);
  const head = (history || []).find((r: Any) => r.seal);
  if (!chk) return <p className="chainline" id="chainLine"><span className="mono-muted">Seal not checked yet</span></p>;
  if (!(desktop || WEB) || !head) return <p className="chainline" id="chainLine"><span className="mono-muted">{chk.message || 'No sealed revisions yet.'}</span></p>;
  const copy = () => { navigator.clipboard?.writeText(head.seal).then(() => flash('Head seal copied.', 'ok'), () => flash('Clipboard refused. Select the seal and copy it with your keyboard.', 'err')); };
  return (
    <p className="chainline" id="chainLine">{chk.ok
      ? <><span className="good">✓ Revision chain intact</span> <span className="mono-muted">{A.plural((history || []).filter((r: Any) => r.seal).length, 'sealed revision') + ' re-verified from stored snapshots'}</span><br />
        <span className="mono-muted">Head seal, revision {head.rev}: </span><code className="headseal">{head.seal}</code> <button className="btn sm" type="button" id="copySeal" onClick={copy}>Copy</button><br />
        <span className="mono-muted">The chain catches accidental and careless edits. It uses no secret key, so someone who can edit the store could rewrite it and recompute every seal. To detect that, keep the head seal somewhere they cannot change: every exported report prints it beside the sign-off.</span></>
      : <><span className="bad">✗ Chain broken at revision {chk.broken}</span> <span className="mono-muted">{chk.message}</span></>}</p>);
}

/* 11.3: compare two revisions (compareBlock), from the stored client snapshots */
function Compare() {
  const { A, history, desktop, saveFile, flash } = useAA();
  const H = history || [];
  const [a, setA] = useState<string | null>(null), [b, setB] = useState('current');
  const [lines, setLines] = useState<Any[] | null>(null), [err, setErr] = useState<string | null>(null);
  if (!desktop && !WEB) return <p className="mono-muted">Comparing any two revisions needs the stored snapshots kept by the desktop app. Here, Table 11.1 shows changes since the last save and each revision lists its own changes.</p>;
  if (H.length < 1) return <p className="mono-muted">Nothing to compare yet.</p>;
  const from = a ?? String(H[Math.min(1, H.length - 1)].rev);
  const reg = async (rev: string) => {
    if (rev === 'current') return A.clone(A.DB);
    const client = await api().RestoreRevision(+rev);
    return A.normalise(JSON.parse(await api().ModuleRegister('ai', client)));
  };
  const run = () => { setLines(null); setErr(null); Promise.all([reg(from), reg(b)]).then(p => setLines(A.diffLines(p[0], p[1])), e => setErr(String(e))); };
  const exp = async () => {
    const title = (A.DB.meta.org || '') + ': changes from rev. ' + from + ' to ' + (b === 'current' ? 'current' : 'rev. ' + b);
    const html = '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>' + A.esc(title) + '</title><style>body{font:10.5px/1.5 "IBM Plex Mono",Menlo,monospace;color:#18271a;max-width:900px;margin:24px auto;padding:0 16px}h1{font:600 16px Georgia,serif}li.c-add{color:#2f8a12}li.c-del{color:#b4471a}</style></head><body><h1>' + A.esc(title) + '</h1><p>Generated ' + A.esc(A.fmtDate(new Date())) + '. ' + A.plural(lines!.length, 'change') + '.</p><ul>' + lines!.map((l: Any) => '<li class="c-' + l.t + '">' + A.esc(l.text) + '</li>').join('') + '</ul></body></html>';
    try { const p = await saveFile(A.fileStem() + '-changes-' + from + '-to-' + b + '.html', html, { html: true }); flash(p ? 'Exported to ' + p + '.' : 'Export cancelled.', p ? 'ok' : 'err'); } catch (e) { flash('Export failed: ' + e, 'err'); }
  };
  const opt = H.map((h: Any) => <option key={h.rev} value={h.rev}>{'Rev. ' + h.rev + ' · ' + String(h.date).slice(0, 10)}</option>);
  return <>
    <div className="cmp"><label>From <select id="cmpA" value={from} onChange={e => setA(e.target.value)}>{opt}</select></label>
      <label>To <select id="cmpB" value={b} onChange={e => setB(e.target.value)}><option value="current">Current (with unsaved changes)</option>{opt}</select></label>
      <button className="btn" type="button" id="cmpGo" onClick={run}>Compare</button>{lines && lines.length ? <button className="btn" type="button" id="cmpExp" onClick={exp}>Export change report</button> : null}</div>
    {err ? <p className="bad">{err}</p> : null}
    {lines ? lines.length ? <ul className="chg">{lines.map((l: Any, i: number) => <li key={i} className={'c-' + l.t}>{l.text}</li>)}</ul> : <p className="good">No differences.</p> : null}
  </>;
}

export function RevisionsSheet() {
  const { A, st, changed, save, history, restore, rev, desktop } = useAA();
  const [note, setNote] = useState('');
  const pend = A.diffLines(A.BASE, A.DB);
  const discard = () => { A.DB = A.normalise(A.clone(A.BASE)); st.draft = null; if (st.sel && !A.kindOf(st.sel)) st.sel = null; changed(); };
  return (
    <div className="page">
      <SheetHead n="11" title="Revisions" lede="What changed, when. Each save writes a revision of the whole client with its change list, sealed with a SHA-256 hash that also covers the revision before it, so any later edit to the history shows." />
      <ChainLine />
      <div className="fig">
        <Tab n="11.1" title="Unsaved changes" cap={pend.length ? A.plural(pend.length, 'change') + ' since revision ' + rev + '.' : 'Nothing has changed since revision ' + rev + '.'} />
        {pend.length ? <>
          <div className="revnote"><label>Revision note <input type="text" id="revnote" maxLength={140} placeholder="What and why, in a line" value={note} onChange={e => { setNote(e.target.value); st.revnote = e.target.value; }} /></label>{' '}
            <Btn cls="pri" onClick={() => save(note.trim())}>Save revision {rev + 1}</Btn>{' '}
            <button className="btn" type="button" id="discard" onClick={discard}>Discard changes</button></div>
          <ul className="chg">{pend.map((l: Any, i: number) => <li key={i} className={'c-' + l.t}>{l.text}</li>)}</ul>
        </> : null}
      </div>
      <div className="fig">
        <Tab n="11.2" title="History" cap="Newest first. Revisions are of the whole client, so they list changes from every atlas." />
        {history == null ? <p className="mono-muted">Loading…</p> : history.length ? history.map((r: Any) => (
          <div key={r.rev} className="rev">
            <div className="revh"><b>Rev. {r.rev}</b>{r.seal ? <> <span className="mono-muted" data-tip={A.esc('SHA-256 ' + r.seal)}>#{String(r.seal).slice(0, 10)}</span></> : null} · {A.fmtD(String(r.date).slice(0, 10))}{r.by ? ' · ' + r.by : ''}{r.note ? <> · <i>{r.note}</i></> : null} <span className="mono-muted">{A.plural(r.total || 0, 'change')}</span>
              {(desktop || WEB) && r.rev !== rev ? (r.kept === false ? <> <span className="mono-muted">snapshot not kept</span></> : <> <Btn cls="sm" onClick={() => restore(r.rev)}>Restore as new revision</Btn></>) : null}</div>
            {(r.changes || []).length ? <ul className="chg">{r.changes.map((c: string, i: number) => <li key={i}>{c}</li>)}{(r.total || 0) > r.changes.length ? <li className="mono-muted">and {r.total - r.changes.length} more</li> : null}</ul> : null}
          </div>)) : <p className="mono-muted">No revisions recorded yet.</p>}
      </div>
      <div className="fig">
        <Tab n="11.3" title="Compare revisions" cap="Every difference between two saved revisions, or between a revision and the current state." />
        <Compare />
      </div>
    </div>);
}
