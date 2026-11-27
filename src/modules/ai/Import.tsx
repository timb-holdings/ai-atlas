// The AI Deployment Atlas's CSV import (web/js/11-import.js), with discovery of shadow AI
// from app inventories (14-extras.js), in React. The atlas's own planImport and planDiscovery do the work.
import { useRef, useState } from 'react';
import { Fld, Modal, Sel } from '../app/Forms';
import { useAA, type Any } from './ui';

export function ImportDialog({ close }: { close(): void }) {
  const { A, st, changed, flash, desktop, saveFile, openText } = useAA();
  const form = useRef<HTMLFormElement>(null);
  const [plan, setPlan] = useState<Any>(null);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const template = async (k: string) => {
    try { const p = await saveFile('atlas-' + A.CSV_KIND_NAME[k].replace(/ /g, '-') + '-template.csv', A.templateCSV(k)); setErr(''); if (p) setNote(desktop ? 'Exported to ' + p + '.' : 'Exported ' + p + '.'); else setErr('Export cancelled.'); }
    catch (e) { setErr('Export failed: ' + e); }
  };
  const check = (text: string) => {
    const kk = (form.current!.querySelector('select[name=ikind]') as HTMLSelectElement).value;
    const p = kk === 'disc' ? A.planDiscovery(text, 'an application inventory') : A.planImport(text, kk);
    setNote('');
    if (p.error) { setErr(p.error); setPlan(null); return; }
    setErr(''); setPlan(p);
  };
  const read = async () => {
    if (desktop) { try { const t = await openText('Import a CSV file', '*.csv'); if (t) check(t); } catch (e) { setErr('Could not read the file: ' + e); } return; }
    const f = (form.current!.querySelector('input[name=ifile]') as HTMLInputElement | null)?.files?.[0];
    if (!f) { setErr('Choose a CSV file first.'); return; }
    const r = new FileReader(); r.onload = () => check(String(r.result)); r.onerror = () => setErr('Could not read the file.'); r.readAsText(f);
  };
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan || plan.error || plan.errors.length) return;
    const keep = A.DB.history; A.DB = A.normalise(plan.db); A.DB.history = keep;
    close(); st.sel = null; changed(); flash('Imported ' + A.plural(plan.rows, 'row') + ' as unsaved changes. Review on Sheet 11, then save.');
  };
  const list = (l: string[], n: number, cls = 'iw') => l.length ? <ul className={cls}>{l.slice(0, n).map((w, i) => <li key={i}>{w}</li>)}{l.length > n ? <li>and {l.length - n} more</li> : null}</ul> : null;
  return (
    <Modal>
      <div className="mhd"><span className="sn">IMPORT</span><h3>Import from CSV</h3></div>
      <form id="imf" ref={form} onSubmit={go}>
        <div className="fg">
          <Fld label="What the file holds" wide={2}><Sel name="ikind" opts={[['auto', 'Work it out from the headings'], ['dep', 'Deployments'], ['src', 'Data sources'], ['mdl', 'Models'], ['disc', 'Discovered apps: Entra, Okta, Defender for Cloud Apps, Netskope or any app list']]} val="auto" /></Fld>
          {desktop ? null : <Fld label="CSV file" wide={2}><input type="file" name="ifile" accept=".csv,text/csv" /></Fld>}
        </div>
        <p className="rule-note" style={{ padding: '0 16px' }}>Rows merge by ID, then by name; empty cells leave existing values alone. In a deployments file, sources and models are matched by ID or name, and unknown ones are created as stubs to complete later. Nothing is saved until you save a revision.</p>
        <div className="acts" style={{ padding: '0 16px' }}><span className="mono-muted">Templates:</span>{[['dep', 'Deployments'], ['src', 'Data sources'], ['mdl', 'Models']].map(k => <button key={k[0]} className="btn sm" type="button" data-tpl={k[0]} onClick={() => template(k[0])}>{k[1]}</button>)}</div>
        <div id="iprev">
          {note ? <p className="good" style={{ padding: '0 16px' }}>{note}</p> : null}
          {plan ? <div className="iprev"><b>{A.plural(plan.rows, 'row')} of {plan.kind === 'disc' ? 'discovered apps' : A.CSV_KIND_NAME[plan.kind]}</b>: {plan.add}{plan.kind === 'disc' ? ' AI apps to add as shadow deployments for triage' : ' to add, ' + plan.upd + ' to update'}
            {plan.stubs.length ? ', ' + A.plural(plan.stubs.length, 'stub') + ' created (' + plan.stubs.slice(0, 8).join(', ') + (plan.stubs.length > 8 ? ' and more' : '') + ')' : ''}{plan.units.length ? ', new units: ' + plan.units.join(', ') : ''}.
            {plan.hits ? list(plan.hits, 30) : null}
            {list(plan.warn, 20)}
            {plan.errors.length ? <><p className="bad">The result would not be a valid register, so nothing can be applied:</p>{list(plan.errors.slice(0, 12), 12, 'iw bad')}</> : null}
          </div> : null}
        </div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" id="imCan" onClick={close}>Cancel</button>
          <button className="btn" type="button" id="imRead" onClick={read}>{desktop ? 'Choose file and check' : 'Check file'}</button>
          <button className="btn pri" type="submit" id="imGo" disabled={!plan || !!plan.errors.length}>Apply as unsaved changes</button></div>
      </form>
    </Modal>);
}
