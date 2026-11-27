// The AI Deployment Atlas's own small renderers (web/js/02-shell.js and 06-dossier.js),
// with the kit's shared ones.
import { Fragment, type ReactNode } from 'react';
import { useAA, type Any } from '../kit/ui';
export * from '../kit/ui';

export function TierChip({ t }: { t: string }) {
  return <span className={'tb-chip t-' + t} aria-hidden="true">{t === 'X' ? '?' : t}</span>;
}
/** tierLabel: pass the deployment to show the register's own name for its tier */
export function TierLabel({ t, d }: { t: string; d?: Any }) {
  const { A } = useAA();
  const T = A.TIERS[t] || A.TIERS.X, own = d && d.labels && d.labels.tier;
  return <span className="tierlab" data-tip={own ? A.esc('Counts as ' + t + ' · ' + T.name) : undefined}><TierChip t={t} />{own || T.name}</span>;
}
export function statusText(A: Any, s: string, d?: Any) {
  const S = A.STATUS[s] || { g: '?', name: s }, own = d && d.labels && d.labels.status;
  return S.g + ' ' + (own || S.name);
}
/** kv: the AI atlas keeps empty values (they show as blank), and drops only missing rows */
export function Kv({ rows }: { rows: ([string, ReactNode] | null | false | undefined)[] }) {
  return <dl className="kv">{rows.filter(Boolean).map(r => { const [k, v] = r as [string, ReactNode]; return <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>; })}</dl>;
}
/** ref: a record by ID and name */
export function Ref({ id }: { id: string }) {
  const { A, select } = useAA();
  const k = A.kindOf(id), o = k === 'src' ? A.src(id) : k === 'mdl' ? A.mdl(id) : A.dep(id);
  return <><span className="lnk" data-sel={id} onClick={e => { e.stopPropagation(); A.st.pin = null; select(id); }}>{id}</span> {o ? o.name : '(missing reference)'}</>;
}
/** a span that selects a record, as the original's data-sel */
export function Sel({ id, cls, tip, children }: { id: string; cls?: string; tip?: string; children: ReactNode }) {
  const { A, select } = useAA();
  return <span className={cls} data-sel={id} data-tip={tip} onClick={e => { e.stopPropagation(); A.st.pin = null; select(id); }}>{children}</span>;
}
