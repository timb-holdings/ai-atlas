// The AI Deployment Atlas's exports (web/js/08-report.js, 13-docx.js and 14-extras.js), in React:
// the full report as PDF or HTML, Word, the three register CSVs, the register as JSON,
// plain or encrypted, and the rule pack for Greg. The summary, cover, Word file and
// CSVs are the atlas's own builders; the sheets are drawn by the React sheets.
import { useRef, useState, type ReactElement } from 'react';
import { fonts, renderOff } from '../app/Report';
import { Fld, Modal, Sel } from '../app/Forms';
import { ATLAS_CSS } from './atlas.css.generated';
import { EgressSheet, FindingsSheet, ImpactSheet, MatrixSheet, RiskSheet } from './Analysis';
import { DepDossier } from './Dossier';
import { ObligationsSheet, OwnersSheet, RegisterSheet, ReviewsSheet } from './Governance';
import { SchematicSVG } from './MapSheet';
import { askPass } from './Store';
import { useAA, type Any, type Ctx } from './ui';

export const REPORT_SECTIONS: [string, string, boolean][] = [
  ['summary', 'Executive summary', true], ['schematic', 'Fig. 1 Schematic', true], ['matrix', 'Classification matrix', true], ['risk', 'Risk scores and method', true],
  ['findings', 'Rule engine findings', true], ['egress', 'Data egress', true], ['impact', 'Impact and concentration', true], ['obligations', 'Obligations crosswalk', true],
  ['reviews', 'Review cadence and gap age', true], ['owners', 'Ownership', true], ['register', 'Register', true], ['dossiers', 'Deployment dossiers', true], ['history', 'Revision history', true]];
const SHEETS: Record<string, () => ReactElement> = {
  matrix: () => <MatrixSheet />, risk: () => <RiskSheet />, findings: () => <FindingsSheet />, egress: () => <EgressSheet />, impact: () => <ImpactSheet />,
  obligations: () => <ObligationsSheet />, reviews: () => <ReviewsSheet />, owners: () => <OwnersSheet />, register: () => <RegisterSheet />
};

/** the client's head seal stands in for the atlas's own (headSeal reads BASE.history), while fn runs */
function withSeal<T>(ctx: Ctx, fn: () => T): T {
  const { A } = ctx, head = (ctx.history || []).find((r: Any) => r.seal), had = A.BASE.history;
  A.BASE.history = head ? [{ rev: head.rev, hash: head.seal }] : [];
  try { return fn(); } finally { A.BASE.history = had; }
}

export async function buildReport(ctx: Ctx, opts: Any) {
  const { A, st } = ctx;
  const keep = { q: st.q, bu: st.bu, tier: st.tier, status: st.status, stype: st.stype, gaps: st.gaps, sel: st.sel, sort: st.sort, hover: st.hover, pin: st.pin, units: st.units, impact: st.impact };
  if (opts.scope !== 'filter') { st.q = ''; st.bu = ''; st.tier = ''; st.status = ''; st.stype = ''; st.gaps = false; }
  st.sel = null; st.hover = null; st.pin = null; st.sort = { k: 'id', d: 1 }; st.units = {};
  const body: string[] = [], draft = A.isDirty(), gen = new Date(), esc = A.esc;
  const off = (el: ReactElement) => renderOff(ctx, el);
  A.bust();
  try {
    const deps = A.visibleDeps();
    const scopeText = opts.scope === 'filter' ? 'Filtered view: ' + [st.bu && ('unit ' + st.bu), st.tier && ('tier ' + st.tier), st.status && ('status ' + st.status), st.stype && ('source type ' + st.stype), st.gaps && 'gaps and findings only', st.q && ('search “' + st.q + '”')].filter(Boolean).join(', ') : 'Whole register';
    if (opts.sections.indexOf('summary') >= 0) body.push(withSeal(ctx, () => A.reportSummary(deps, opts, scopeText, draft, gen)));
    else body.push('<section class="rcover slim">' + A.coverBlock(opts, scopeText, draft, gen) + '</section>');
    REPORT_SECTIONS.forEach(s => {
      if (opts.sections.indexOf(s[0]) < 0) return;
      if (s[0] === 'schematic') body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">SHEET 1</div><h1>Schematic</h1><p>Lineage of every deployment in scope: data sources on the left, deployments grouped by unit in the centre, models and providers on the right.</p></div>' + off(<SchematicSVG hostW={1420} hostH={0} />) + '</div></section>');
      else if (SHEETS[s[0]]) body.push('<section class="rsec">' + off(SHEETS[s[0]]()) + '</section>');
      else if (s[0] === 'dossiers') {
        const sorted = deps.slice().sort((a: Any, b: Any) => (A.F(b).active - A.F(a).active) || (A.F(b).residual - A.F(a).residual));
        body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">APPENDIX A</div><h1>Deployment dossiers</h1><p>One file per deployment in scope, ordered by residual risk.</p></div><div class="dzgrid">' +
          sorted.map((d: Any) => '<div class="dzcard">' + off(<DepDossier d={d} />) + '</div>').join('') + '</div></div></section>');
      } else if (s[0] === 'history') {
        const H = (ctx.history || []).slice(0, 25);
        body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">APPENDIX B</div><h1>Revision history</h1><p>The ' + A.plural(H.length, 'most recent revision') + ', newest first.</p></div>' +
          (H.length ? H.map((r: Any) => '<div class="rev"><div class="revh"><b>Rev. ' + esc(r.rev) + '</b> · ' + esc(A.fmtD(String(r.date).slice(0, 10))) + (r.by ? ' · ' + esc(r.by) : '') + (r.note ? ' · <i>' + esc(r.note) + '</i>' : '') + ' <span class="mono-muted">' + A.plural(r.total || 0, 'change') + '</span></div>' +
            ((r.changes || []).length ? '<ul class="chg">' + r.changes.slice(0, 30).map((c: string) => '<li>' + esc(c) + '</li>').join('') + ((r.changes.length > 30 || (r.total || 0) > r.changes.length) ? '<li class="mono-muted">and more</li>' : '') + '</ul>' : '') + '</div>').join('') : '<p class="mono-muted">No revisions recorded.</p>') +
          (draft ? '<h2 style="margin-top:14px"><b>DRAFT</b>Changes not yet saved</h2><ul class="chg">' + A.diffLines(A.BASE, A.DB).map((l: Any) => '<li class="c-' + l.t + '">' + esc(l.text) + '</li>').join('') + '</ul>' : '') + '</div></section>');
      }
    });
  } finally { Object.assign(st, keep); A.bust(); }
  const mark = esc(opts.mark || ''), title = esc((opts.forOrg || A.DB.meta.org) + ' · AI Deployment Atlas · Rev. ' + A.DB.meta.revision + (draft ? ' draft' : ''));
  return '<!DOCTYPE html>\n<html lang="en-GB" data-plate="paper">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n' + (await fonts()) + '\n<style>' + ATLAS_CSS + A.REPORT_CSS + '</style>\n</head>\n<body class="report">\n' +
    '<div class="screen-note">Print or save as PDF from your browser (Cmd+P or Ctrl+P). Landscape and background graphics are set for you.</div>' +
    body.map(b => b.replace(/^<section class="(rsec|rcover[^"]*)">/, x => x + '<div class="rfoot"><span>' + title + '</span><span>' + mark + '</span><span>Generated ' + esc(A.fmtDate(new Date())) + '</span></div>')).join('\n') + '\n</body>\n</html>\n';
}

export function ExportDialog({ close }: { close(): void }) {
  const ctx = useAA();
  const { A, st, desktop, saveFile, flash } = ctx;
  const form = useRef<HTMLFormElement>(null);
  const [fmt, setFmt] = useState(desktop ? 'pdf' : 'html');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const filtered = !!(st.q || st.bu || st.tier || st.status || st.stype || st.gaps);
  const FMTS: [string, string][] = (desktop ? [['pdf', 'Report: PDF']] as [string, string][] : []).concat([['html', 'Report: print-ready HTML' + (desktop ? '' : ' (save as PDF from the browser)')], ['docx', 'Report: Word (summary, register, findings, obligations, gaps)'], ['csv', 'Deployments: CSV'], ['csvsrc', 'Data sources: CSV'], ['csvmdl', 'Models: CSV'], ['json', 'Whole register: JSON (imports into the atlas)'], ['jsonenc', 'Whole register: encrypted JSON (passphrase)'], ['greg', 'Rule pack for Greg: policy-as-code JSON']]);
  const rep = fmt === 'html' || fmt === 'pdf', noScope = ['json', 'jsonenc', 'csvsrc', 'csvmdl', 'greg'].indexOf(fmt) >= 0;
  const put = async (out: { name: string; text: string; pdf?: boolean; html?: boolean; b64?: boolean }) => {
    try {
      if (out.pdf) flash('Building the PDF…');
      const p = await saveFile(out.name, out.text, { html: out.html, pdf: out.pdf, b64: out.b64 });
      setBusy(false);
      if (!p) { setErr('Export cancelled.'); return false; }
      close(); flash(desktop ? (out.pdf ? 'Saved ' + p + '.' : 'Exported to ' + p + (out.html ? '. Opened in your browser: print to save as PDF.' : '.')) : 'Exported ' + p + (out.html ? '. Open it in a browser and print to save as PDF.' : '.'), 'ok');
      return true;
    } catch (er) { setBusy(false); setErr(out.pdf ? 'PDF failed: ' + er + '. Choose the HTML report instead and print it from your browser.' : 'Export failed: ' + er); return false; }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = A.formVals(form.current), name = A.fileStem();
    const opts = { scope: v.scope, sections: v.sec || [], mark: (v.mark || '').trim(), forOrg: (v['for'] || '').trim() };
    let out: { name: string; text: string; pdf?: boolean; html?: boolean; b64?: boolean };
    try {
      if (v.fmt === 'csv') out = { name: name + '-deployments.csv', text: A.registerCSV(opts) };
      else if (v.fmt === 'docx') out = { name: name + '-report.docx', text: A.b64(withSeal(ctx, () => A.buildDocx(opts))), b64: true };
      else if (v.fmt === 'greg') out = { name: name + '-greg-policy-pack.json', text: A.gregPack() };
      else if (v.fmt === 'jsonenc') {
        const plain = JSON.stringify(A.DB, null, 1); close();
        askPass('Encrypt the register', true, async pw => {
          const t = await A.encryptText(plain, pw);
          const p = await saveFile(name + '-encrypted.json', t);
          flash(p ? (desktop ? 'Exported to ' + p + '.' : 'Exported ' + p + '.') : 'Export cancelled.', p ? 'ok' : 'err');
        });
        return;
      }
      else if (v.fmt === 'csvsrc') out = { name: name + '-sources.csv', text: A.sourcesCSV() };
      else if (v.fmt === 'csvmdl') out = { name: name + '-models.csv', text: A.modelsCSV() };
      else if (v.fmt === 'json') out = { name: name + '.json', text: JSON.stringify(A.DB, null, 1) };
      else {
        if (!opts.sections.length) { setErr('Pick at least one section.'); return; }
        setBusy(true);
        out = { name: name + '-report.' + (v.fmt === 'pdf' ? 'pdf' : 'html'), text: await buildReport(ctx, opts), pdf: v.fmt === 'pdf', html: v.fmt !== 'pdf' };
      }
    } catch (er) { setBusy(false); setErr('Could not build the export: ' + ((er as Error)?.message || er)); return; }
    await put(out);
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">EXPORT</span><h3>Export from {A.DB.meta.org}, rev. {A.DB.meta.revision}</h3></div>
      <form id="exf" ref={form} onSubmit={submit}>
        <div className="fg">
          <Fld label="Format" wide={4}><select name="fmt" value={fmt} onChange={e => setFmt(e.target.value)}>{FMTS.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></Fld>
          <label className="fl wide" style={{ display: noScope ? 'none' : '' }}><span>Scope</span><Sel name="scope" opts={[['all', 'Whole register'], ['filter', 'Current filter only' + (filtered ? '' : ' (no filter set)')]]} val="all" /></label>
          <div className="fl wide" id="exsec" style={{ display: rep ? '' : 'none' }}><span>Report sections</span>
            <div className="cks">{REPORT_SECTIONS.map(s => <label key={s[0]} className="ck"><input type="checkbox" name="sec" value={s[0]} defaultChecked={s[2]} /> <span>{s[1]}</span></label>)}</div></div>
          <Fld label="Classification marking" hint="printed on every page"><input name="mark" type="text" defaultValue="Confidential" /></Fld>
          <Fld label="Prepared for"><input name="for" type="text" defaultValue={A.DB.meta.org || ''} /></Fld>
        </div>
        {A.isDirty() ? <p className="bad">You have unsaved changes. The export includes them and is labelled as a draft of rev. {Number(A.BASE.meta.revision) + 1}.</p> : null}
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" id="exCan" onClick={close}>Cancel</button><button className="btn pri" type="submit" disabled={busy}>{busy ? 'Working…' : 'Export'}</button></div>
      </form>
    </Modal>);
}
