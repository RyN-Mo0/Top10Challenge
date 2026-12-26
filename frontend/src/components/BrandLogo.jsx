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
        className="brand-mark shrink-0 rounded-[18px] object-cover"
      />

      {showText && (
        <div className="min-w-0">
          <p className={`${titleClassName} whitespace-nowrap font-black text-[#f0eadb]`}>
            تحدي توب 10
          </p>
          {showSubtitle && (
            <p className={`${subtitleClassName} mt-0.5 whitespace-nowrap font-semibold tracking-[0.10em] text-[#93a8c1]`}>
              TOP 10 CHALLENGE
            </p>
          )}
        </div>
      )}
    </div>
  );
}
