export function DuotonePhoto({
  name,
  width,
  height,
  alt,
  className = "",
}: {
  name: "shop" | "field";
  width: number;
  height: number;
  alt: string;
  className?: string;
}) {
  return (
    <picture>
      <source srcSet={`/photos/${name}.avif`} type="image/avif" />
      <img src={`/photos/${name}.webp`} width={width} height={height} alt={alt} className={className} />
    </picture>
  );
}
