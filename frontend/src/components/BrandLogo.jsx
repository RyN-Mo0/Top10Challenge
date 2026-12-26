export default function BrandLogo({
  size = 56,
  showText = true,
  showSubtitle = true,
  className = "",
  titleClassName = "text-xl",
  subtitleClassName = "text-xs",
}) {
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <img
        src="/brand-mark.svg"
        alt="شعار تحدي توب 10"
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        className="shrink-0 rounded-[18px] border border-[#bca577]/35 bg-[#292430] object-cover shadow-[0_8px_22px_rgba(0,0,0,.28)]"
      />

      {showText && (
        <div className="min-w-0">
          <p className={`${titleClassName} whitespace-nowrap font-black text-[#f1e8d8]`}>
            تحدي توب 10
          </p>
          {showSubtitle && (
            <p className={`${subtitleClassName} mt-0.5 whitespace-nowrap font-semibold tracking-[0.08em] text-[#b9ad9c]`}>
              TOP 10 CHALLENGE
            </p>
          )}
        </div>
      )}
    </div>
  );
}
