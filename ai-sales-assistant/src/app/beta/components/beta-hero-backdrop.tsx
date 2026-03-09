type TileVariant = "cover" | "stripe" | "split" | "label" | "stack" | "orb";

type Tile = {
  className: string;
  rotate: string;
  base: string;
  pattern: string;
  glow: string;
  variant: TileVariant;
};

const tiles: Tile[] = [
  {
    className:
      "left-[-8%] top-[4%] h-[180px] w-[132px] sm:left-[0%] sm:top-[6%] sm:h-[240px] sm:w-[172px] lg:left-[2%] lg:top-[8%] lg:h-[290px] lg:w-[208px]",
    rotate: "-16deg",
    base: "linear-gradient(145deg, rgba(2,6,23,0.96) 0%, rgba(6,78,59,0.92) 52%, rgba(17,94,89,0.82) 100%)",
    pattern:
      "radial-gradient(circle at 24% 22%, rgba(244,255,255,0.18), transparent 18%), linear-gradient(132deg, transparent 0 30%, rgba(255,255,255,0.08) 30% 34%, transparent 34% 100%), linear-gradient(32deg, transparent 0 58%, rgba(45,212,191,0.14) 58% 66%, transparent 66% 100%)",
    glow: "rgba(45, 212, 191, 0.30)",
    variant: "cover",
  },
  {
    className:
      "left-[34%] top-[0%] h-[170px] w-[140px] sm:left-[34%] sm:top-[4%] sm:h-[216px] sm:w-[176px] lg:left-[31%] lg:top-[5%] lg:h-[270px] lg:w-[212px]",
    rotate: "13deg",
    base: "linear-gradient(155deg, rgba(8,47,73,0.94) 0%, rgba(8,145,178,0.86) 56%, rgba(34,211,238,0.68) 100%)",
    pattern:
      "radial-gradient(circle at 74% 24%, rgba(255,255,255,0.18), transparent 16%), linear-gradient(45deg, transparent 0 40%, rgba(255,255,255,0.07) 40% 44%, transparent 44% 100%), linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.12))",
    glow: "rgba(103, 232, 249, 0.30)",
    variant: "stripe",
  },
  {
    className:
      "right-[-9%] top-[8%] h-[176px] w-[132px] sm:right-[2%] sm:top-[10%] sm:h-[232px] sm:w-[176px] lg:right-[5%] lg:top-[10%] lg:h-[286px] lg:w-[208px]",
    rotate: "-11deg",
    base: "linear-gradient(140deg, rgba(10,10,35,0.95) 0%, rgba(12,74,110,0.86) 48%, rgba(20,184,166,0.72) 100%)",
    pattern:
      "radial-gradient(circle at 28% 18%, rgba(255,255,255,0.16), transparent 18%), linear-gradient(124deg, transparent 0 46%, rgba(255,255,255,0.06) 46% 50%, transparent 50% 100%), linear-gradient(8deg, transparent 0 70%, rgba(20,184,166,0.2) 70% 78%, transparent 78% 100%)",
    glow: "rgba(20, 184, 166, 0.28)",
    variant: "split",
  },
  {
    className:
      "left-[10%] top-[28%] h-[182px] w-[140px] sm:left-[14%] sm:top-[31%] sm:h-[224px] sm:w-[182px] lg:left-[12%] lg:top-[30%] lg:h-[270px] lg:w-[222px]",
    rotate: "11deg",
    base: "linear-gradient(150deg, rgba(15,23,42,0.95) 0%, rgba(21,94,117,0.90) 62%, rgba(45,212,191,0.60) 100%)",
    pattern:
      "radial-gradient(circle at 76% 22%, rgba(255,255,255,0.14), transparent 14%), linear-gradient(48deg, transparent 0 34%, rgba(255,255,255,0.08) 34% 37%, transparent 37% 100%), linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.10))",
    glow: "rgba(94, 234, 212, 0.26)",
    variant: "label",
  },
  {
    className:
      "left-[50%] top-[26%] h-[190px] w-[144px] sm:left-[50%] sm:top-[30%] sm:h-[236px] sm:w-[186px] lg:left-[49%] lg:top-[29%] lg:h-[286px] lg:w-[226px]",
    rotate: "-14deg",
    base: "linear-gradient(150deg, rgba(3,7,18,0.96) 0%, rgba(22,78,99,0.90) 56%, rgba(8,145,178,0.68) 100%)",
    pattern:
      "radial-gradient(circle at 18% 18%, rgba(255,255,255,0.18), transparent 15%), linear-gradient(140deg, transparent 0 54%, rgba(255,255,255,0.07) 54% 58%, transparent 58% 100%), linear-gradient(18deg, transparent 0 72%, rgba(125,211,252,0.18) 72% 78%, transparent 78% 100%)",
    glow: "rgba(125, 211, 252, 0.24)",
    variant: "stack",
  },
  {
    className:
      "right-[-4%] top-[37%] h-[182px] w-[136px] sm:right-[7%] sm:top-[40%] sm:h-[224px] sm:w-[176px] lg:right-[9%] lg:top-[38%] lg:h-[274px] lg:w-[214px]",
    rotate: "10deg",
    base: "linear-gradient(150deg, rgba(12,10,44,0.94) 0%, rgba(15,118,110,0.86) 58%, rgba(45,212,191,0.62) 100%)",
    pattern:
      "radial-gradient(circle at 70% 18%, rgba(255,255,255,0.18), transparent 16%), linear-gradient(126deg, transparent 0 38%, rgba(255,255,255,0.08) 38% 42%, transparent 42% 100%), linear-gradient(0deg, rgba(255,255,255,0.02), rgba(255,255,255,0.12))",
    glow: "rgba(45, 212, 191, 0.28)",
    variant: "orb",
  },
];

function PosterArt({ variant }: { variant: TileVariant }) {
  if (variant === "cover") {
    return (
      <>
        <div className="absolute left-[14%] top-[15%] h-[47%] w-[70%] rounded-[18px] border border-white/10 bg-[linear-gradient(160deg,rgba(255,255,255,0.12),rgba(255,255,255,0.03))]" />
        <div className="absolute left-[22%] top-[24%] h-[22%] w-[48%] rounded-full bg-white/10 blur-[1px]" />
        <div className="absolute right-[18%] top-[22%] h-[14%] w-[14%] rounded-full border border-white/14 bg-black/18" />
        <div className="absolute inset-x-[15%] bottom-[14%] h-[16%] rounded-[16px] border border-white/8 bg-black/18" />
      </>
    );
  }

  if (variant === "stripe") {
    return (
      <>
        <div className="absolute left-[10%] top-[22%] h-[14%] w-[78%] -rotate-[8deg] rounded-full bg-white/10" />
        <div className="absolute left-[14%] top-[38%] h-[26%] w-[58%] rounded-[18px] border border-white/10 bg-black/14" />
        <div className="absolute right-[14%] top-[34%] h-[30%] w-[18%] rounded-full bg-white/9" />
        <div className="absolute inset-x-[18%] bottom-[14%] h-[12%] rounded-[12px] bg-black/20 ring-1 ring-white/8" />
      </>
    );
  }

  if (variant === "split") {
    return (
      <>
        <div className="absolute left-[14%] top-[14%] h-[54%] w-[28%] rounded-[18px] border border-white/10 bg-white/7" />
        <div className="absolute left-[46%] top-[14%] h-[54%] w-[40%] rounded-[18px] border border-white/10 bg-black/16" />
        <div className="absolute left-[20%] top-[22%] h-[12%] w-[16%] rounded-full bg-white/16" />
        <div className="absolute right-[18%] top-[24%] h-[18%] w-[18%] rounded-[14px] bg-white/8" />
        <div className="absolute inset-x-[14%] bottom-[14%] h-[12%] rounded-[12px] border border-white/8 bg-black/18" />
      </>
    );
  }

  if (variant === "label") {
    return (
      <>
        <div className="absolute left-[14%] top-[16%] h-[18%] w-[34%] rounded-full border border-white/12 bg-white/6" />
        <div className="absolute left-[14%] top-[40%] h-[26%] w-[72%] rounded-[20px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.07),rgba(0,0,0,0.10))]" />
        <div className="absolute left-[20%] top-[48%] h-[8%] w-[36%] rounded-full bg-white/14" />
        <div className="absolute left-[20%] top-[60%] h-[6%] w-[24%] rounded-full bg-white/10" />
        <div className="absolute right-[16%] top-[46%] h-[14%] w-[14%] rounded-full bg-black/18 ring-1 ring-white/10" />
      </>
    );
  }

  if (variant === "stack") {
    return (
      <>
        <div className="absolute left-[22%] top-[20%] h-[40%] w-[48%] rounded-[18px] border border-white/8 bg-black/14" />
        <div className="absolute left-[16%] top-[28%] h-[40%] w-[48%] rounded-[18px] border border-white/8 bg-white/7" />
        <div className="absolute left-[30%] top-[36%] h-[14%] w-[22%] rounded-full bg-white/14" />
        <div className="absolute left-[30%] top-[56%] h-[8%] w-[28%] rounded-full bg-white/10" />
        <div className="absolute right-[18%] bottom-[16%] h-[12%] w-[26%] rounded-[12px] bg-black/18 ring-1 ring-white/8" />
      </>
    );
  }

  return (
    <>
      <div className="absolute left-[16%] top-[18%] h-[44%] w-[68%] rounded-[22px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(0,0,0,0.12))]" />
      <div className="absolute left-[28%] top-[28%] h-[22%] w-[44%] rounded-full bg-white/12" />
      <div className="absolute left-[20%] bottom-[16%] h-[12%] w-[20%] rounded-full bg-white/10" />
      <div className="absolute right-[16%] bottom-[14%] h-[16%] w-[24%] rounded-[14px] border border-white/8 bg-black/18" />
    </>
  );
}

export function BetaHeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(45,212,191,0.20),transparent_32%),linear-gradient(180deg,rgba(2,12,27,0.06),rgba(2,12,27,0.24))]" />

      {tiles.map((tile, index) => (
        <div
          key={index}
          className={`absolute overflow-hidden rounded-[28px] border border-white/10 shadow-[0_22px_50px_rgba(1,6,20,0.34)] ${tile.className}`}
          style={{ transform: `rotate(${tile.rotate})` }}
        >
          <div className="absolute inset-0" style={{ background: tile.base }} />
          <div className="absolute inset-0 opacity-90" style={{ background: tile.pattern }} />
          <div
            className="absolute -right-5 top-4 h-24 w-24 rounded-full blur-2xl"
            style={{ backgroundColor: tile.glow }}
          />
          <div className="absolute inset-[10%] rounded-[20px] border border-white/8" />
          <PosterArt variant={tile.variant} />
        </div>
      ))}

      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(1,15,26,0.12)_0%,rgba(1,15,26,0.08)_36%,rgba(1,15,26,0.66)_72%,rgba(1,15,26,0.92)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[44%] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.12),transparent_68%)]" />
    </div>
  );
}
