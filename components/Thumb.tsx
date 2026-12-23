export default function Thumb({ src, icon, size = 40 }: { src?: string | null; icon?: string | null; size?: number }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="thumb" src={src} alt="" width={size} height={size} />;
  }
  return (
    <span className="thumb thumb-icon" style={{ width: size, height: size, fontSize: size * 0.5 }}>
      {icon || '📊'}
    </span>
  );
}
