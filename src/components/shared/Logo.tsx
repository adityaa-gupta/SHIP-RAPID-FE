interface LogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "dark" | "light";
}

export function Logo({ size = "md", variant = "dark" }: LogoProps) {
  const iconPx = size === "sm" ? 28 : size === "lg" ? 48 : 36;
  // logo.png: globe takes top ~85%, "ShipRapid" text takes bottom ~15% — clip it
  const clipH = Math.round(iconPx * 0.85);
  const isLight = variant === "light";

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
          className={`font-bold ${isLight ? "text-white" : "text-gray-900"} ${
            size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base"
          }`}
        >
          Ship<span className={isLight ? "text-white/75" : "text-brand"}>Rapid</span>
        </span>
        {size !== "sm" && (
          <span className={`text-[9px] font-medium uppercase tracking-widest ${isLight ? "text-white/50" : "text-gray-400"}`}>
            Logistics OS
          </span>
        )}
      </div>
    </div>
  );
}
