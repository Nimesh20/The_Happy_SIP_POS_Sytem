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
      src="/1000510311.jpg"
      width={size}
      height={size}
      alt="Happy Sip"
    />
  );
}
