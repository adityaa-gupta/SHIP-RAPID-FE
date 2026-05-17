interface LogoProps {
  size?: "sm" | "md" | "lg";
}

export function Logo({ size = "md" }: LogoProps) {
  const iconPx = size === "sm" ? 28 : size === "lg" ? 48 : 36;
  // logo.png: globe takes top ~65%, "ShipRapid" text takes bottom ~35% — clip it
  const clipH = Math.round(iconPx * 0.85);

  return (
    <div className="flex items-center gap-2 shrink-0">
      <div
        style={{
          width: iconPx,
          height: clipH,
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <img
          src="/logo.png"
          width={iconPx}
          alt=""
          style={{ display: "block" }}
        />
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`font-bold text-gray-900 ${
            size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base"
          }`}
        >
          Ship<span className="text-brand">Rapid</span>
        </span>
        {size !== "sm" && (
          <span className="text-[9px] font-medium uppercase tracking-widest text-gray-400">
            Logistics OS
          </span>
        )}
      </div>
    </div>
  );
}
