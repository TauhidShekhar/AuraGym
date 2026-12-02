import { CheckCircle2, Minus } from 'lucide-react';
import Card from '../common/Card';

function CellValue({ value, highlighted = false }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center">
        <CheckCircle2 className={highlighted ? 'h-5 w-5 text-accent' : 'h-5 w-5 text-status-success'} />
        <span className="sr-only">Included</span>
      </span>
    );
  }
  if (value === false || value === '—') {
    return (
      <span className="inline-flex items-center justify-center text-text-muted">
        <Minus className="h-4 w-4" />
        <span className="sr-only">Not included</span>
      </span>
    );
  }
  return <span className={highlighted ? 'font-semibold text-accent-hover' : 'text-text-primary'}>{value}</span>;
}

export default function FeatureComparisonTable({ groups = [] }) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-surface-lowest">
              <th className="px-5 py-4 text-label-sm uppercase tracking-wider text-text-muted font-bold">
                Capabilities & Privileges
              </th>
              <th className="px-5 py-4 text-center text-label-md uppercase tracking-wider text-text-primary font-bold">
                Monthly
              </th>
              <th className="px-5 py-4 text-center text-label-md uppercase tracking-wider text-accent-hover font-bold bg-accent/5">
                Half-Yearly
              </th>
              <th className="px-5 py-4 text-center text-label-md uppercase tracking-wider text-text-primary font-bold">
                Yearly
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <FragmentGroup key={group.category} group={group} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function FragmentGroup({ group }) {
  return (
    <>
      <tr className="border-b border-border-divider bg-surface-secondary/70">
        <td colSpan={4} className="px-5 py-2.5 text-label-sm uppercase tracking-widest text-accent font-bold">
          {group.category}
        </td>
      </tr>
      {group.features.map((feat) => (
        <tr key={feat.label} className="border-b border-border-divider last:border-b-0 hover:bg-surface-elevated/50">
          <td className="px-5 py-3.5 text-body-md text-text-secondary">{feat.label}</td>
          <td className="px-5 py-3.5 text-center text-body-md">
            <CellValue value={feat.monthly} />
          </td>
          <td className="px-5 py-3.5 text-center text-body-md bg-accent/5">
            <CellValue value={feat.halfYearly} highlighted />
          </td>
          <td className="px-5 py-3.5 text-center text-body-md">
            <CellValue value={feat.yearly} />
          </td>
        </tr>
      ))}
    </>
  );
}
