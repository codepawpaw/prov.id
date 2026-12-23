function hue(s: string, salt: number) {
  let h = salt;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 360;
}
export default function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const a = hue(name, 7), b = hue(name, 13), c = hue(name, 29);
  return (
    <span
      className="avatar"
      style={{
        width: size, height: size,
        background: `radial-gradient(circle at 30% 30%, hsl(${a} 80% 60%), transparent 60%),
                     radial-gradient(circle at 70% 70%, hsl(${b} 80% 55%), transparent 60%), hsl(${c} 70% 45%)`,
      }}
    />
  );
}
