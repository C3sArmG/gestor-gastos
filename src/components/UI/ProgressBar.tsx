

interface Props {
  percentage: number;
  warningThreshold: number;
  dangerThreshold: number;
}

export default function ProgressBar({ percentage, warningThreshold, dangerThreshold }: Props) {
  const clamped = Math.min(percentage, 100);
  const color =
    percentage >= dangerThreshold ? 'bg-red-500' :
    percentage >= warningThreshold ? 'bg-amber-500' :
    'bg-emerald-500';

  return (
    <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
