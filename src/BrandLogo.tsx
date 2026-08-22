export function BrandLogo({
  size = 72,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      className={`brand-logo ${className}`}
      src="/happy-sip-logo.svg"
      width={size}
      height={size}
      alt="Happy Sip"
    />
  );
}
