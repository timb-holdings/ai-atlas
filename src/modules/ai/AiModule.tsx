// The AI Deployment Atlas inside The Atlas Series: its own sheets, in React, drawn one
// for one from web/js in the atlas. The atlas's engine and the pure parts of its
// sheets run unchanged (atlas.generated.js). Sheet 01, the schematic, comes first.
import { createAiAtlas } from './atlas.generated';
import './atlas.generated.css';
import { EgressSheet, FindingsSheet, ImpactSheet, MatrixSheet, RiskSheet } from './Analysis';
import { Dossier } from './Dossier';
import { RecordForm } from './Forms';
import { ObligationsSheet, OwnersSheet, RegisterSheet, ReviewsSheet } from './Governance';
import { ImportDialog } from './Import';
import { MapSheet } from './MapSheet';
import { PortfolioSheet } from './Portfolio';
import { ExportDialog } from './Report';
import { SettingsSheet } from './Settings';
import { DataSheet, RevisionsSheet } from './Store';
import { Shell, type AtlasConfig, type ShellProps } from '../kit/Shell';
import { useAA, type Any } from './ui';

function Filters({ set }: { set(k: string, v: Any): void }) {
  const { A, st } = useAA();
  const sel = (id: string, k: string, label: string, opts: [string, string][]) =>
    <label>{label} <select id={id} value={st[k] || ''} onChange={e => set(k, e.target.value)}><option value="">All</option>{opts.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></label>;
  return <>
    {sel('fbu', 'bu', 'Unit', A.DB.businessUnits.map((b: string) => [b, b]))}
    {sel('ftier', 'tier', 'Tier', A.TIER_ORDER.map((t: string) => [t, t + ' · ' + A.TIERS[t].name]))}
    {sel('fst', 'status', 'Status', Object.keys(A.STATUS).map((s: string) => [s, A.STATUS[s].name]))}
    {sel('fstype', 'stype', 'Source type', A.SRC_TYPES.map((s: string) => [s, s]))}
  </>;
}

/** risk acceptance is not part of this atlas: findings are cleared by fixing the register */
const NoAccept = ({ close }: { fkey: string; close(): void }) => { close(); return null; };

export const aiAtlas: AtlasConfig = {
  id: 'ai', dom: 'ai', create: createAiAtlas, plateKey: 'atlas.plate',
  views: [['schematic', '01', 'Schematic'], ['matrix', '02', 'Matrix'], ['risk', '03', 'Risk scores'], ['findings', '04', 'Findings'], ['egress', '05', 'Egress'], ['impact', '06', 'Impact'],
    ['obligations', '07', 'Obligations'], ['reviews', '08', 'Reviews'], ['owners', '09', 'Ownership'], ['register', '10', 'Register'], ['revisions', '11', 'Revisions'], ['portfolio', 'P', 'Portfolio'], ['settings', 'S', 'Settings'], ['data', 'A', 'Data']],
  lbl: 'Drawing', sub: 'register of AI systems',
  title: (A, rev) => {
    const m = A.DB.meta, sub = 'Prepared by ' + m.preparedBy + ' · Rev. ' + rev + ' · ' + A.fmtD(m.updated);
    return <div><div className="lbl">Drawing · {m.org}</div><div className="ttl">{m.title} <i>register of AI systems</i></div><div className="sub" data-tip={A.esc(sub)}>{sub}</div></div>;
  },
  kpis: A => {
    const D = A.DB.deployments, act = D.filter(A.active), m = A.DB.meta;
    const hi = D.filter((d: Any) => d.tier === 'H' || d.tier === 'U').length;
    const fd = A.allFindings(D), ch = fd.filter((x: Any) => x.rule.severity === 'Critical' || x.rule.severity === 'High').length;
    const ap = act.filter((d: Any) => A.F(d).aboveAppetite).length;
    const gp = A.sum(act.map((d: Any) => A.F(d).gapCount)), gd = act.filter((d: Any) => A.F(d).gapCount).length;
    const od = act.filter(A.overdue).length;
    return [
      ['all', 'Deployments', D.length, act.length + ' active', false, 'Open the register'],
      ['high', 'High or prohibited', hi, '', hi > 0, 'Filter the register to high-risk tier'],
      ['findings', 'Findings', ch, 'crit./high', ch > 0, 'Open rule engine findings: ' + ch + ' critical or high of ' + fd.length + ' in all'],
      ['appetite', 'Above appetite', ap, 'appetite ' + m.appetite, ap > 0, 'Open residual risk scores'],
      ['gaps', 'Control gaps', gp, 'in ' + gd, gp > 0, 'Required controls missing on active deployments'],
      ['overdue', 'Reviews overdue', od, '', od > 0, 'Open review cadence']];
  },
  kpi: (A, k) => {
    const st = A.st; st.q = ''; st.bu = ''; st.tier = ''; st.status = ''; st.stype = ''; st.gaps = false;
    if (k === 'high') st.tier = 'H';
    return ({ all: 'register', high: 'register', findings: 'findings', appetite: 'risk', gaps: 'reviews', overdue: 'reviews' } as Record<string, string>)[k] || 'register';
  },
  clearFilters: st => { st.q = ''; st.bu = ''; st.tier = ''; st.status = ''; st.stype = ''; st.gaps = false; },
  Filters,
  count: A => { const n = A.DB.deployments.length, v = A.visibleDeps().length; return v === n ? A.plural(n, 'deployment') : v + ' of ' + n + ' shown'; },
  addKinds: [['dep', '+ Deployment'], ['src', '+ Source'], ['mdl', '+ Model']], addButtons: true,
  importLabel: 'Import CSV', findHint: 'ID, name, owner, model', flag: ['gaps', 'Gaps and findings only'], noFilter: ['portfolio'],
  onSelect: (A, id) => { if (A.st.view === 'impact' && id && A.kindOf(id) !== 'dep') A.st.impact = id; },
  beforeSave: A => {
    A.DB.deployments.forEach((d: Any) => { const g = A.gaps(d), gs = d.gapSince || {}, out: Record<string, string> = {}; g.forEach((k: string) => { out[k] = gs[k] || A.isoToday(); }); d.gapSince = out; });
  },
  sheets: { schematic: MapSheet, matrix: MatrixSheet, risk: RiskSheet, findings: FindingsSheet, egress: EgressSheet, impact: ImpactSheet, obligations: ObligationsSheet, reviews: ReviewsSheet,
    owners: OwnersSheet, register: RegisterSheet, revisions: RevisionsSheet, portfolio: PortfolioSheet, settings: SettingsSheet, data: DataSheet },
  Dossier, RecordForm, AcceptForm: NoAccept, ImportDialog, ExportDialog
};

export function AiModule(p: ShellProps) { return <Shell cfg={aiAtlas} {...p} />; }
