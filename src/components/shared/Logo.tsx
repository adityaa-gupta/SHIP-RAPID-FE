interface LogoProps {
  size?: 'sm' | 'md';
}

export function Logo({ size = 'md' }: LogoProps) {
  const isSmall = size === 'sm';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex items-center justify-center rounded-xl bg-brand font-bold text-white ${
          isSmall ? 'h-7 w-7 text-sm' : 'h-9 w-9 text-base'
        }`}
      >
        S
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-semibold text-gray-900 ${isSmall ? 'text-sm' : 'text-base'}`}
        >
          Shiplane
        </span>
        <span className="text-[9px] font-medium uppercase tracking-widest text-gray-400">
          Logistics OS
        </span>
      </div>
    </div>
  );
}
