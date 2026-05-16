import type { ReactNode } from 'react';

interface Props {
  title:    string;
  children: ReactNode;
  action?:  ReactNode;
  empty?:   boolean;
  loading?: boolean;
}

export function ChartCard({ title, children, action, empty, loading }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-800">{title}</p>
        {action}
      </div>
      {loading ? (
        <div className="h-52 bg-gray-50 rounded-lg animate-pulse" />
      ) : empty ? (
        <div className="h-52 flex items-center justify-center text-sm text-gray-400">
          No data for this period
        </div>
      ) : (
        children
      )}
    </div>
  );
}
