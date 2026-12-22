/** Original isometric illustration. The mineral color follows the selected block. */
export function OreSample({ color, ore = true, size }: { color: string; ore?: boolean; size?: number }) {
  const rock = ore ? "#73788e" : color;
  return (
    <svg width={size} height={size} viewBox="0 0 120 116" aria-hidden="true" shapeRendering="crispEdges">
      <path fill={color} opacity=".18" d="M5 86 60 61l55 25-55 27z" />
      <path fill="none" stroke={color} opacity=".7" d="M5 86 60 61l55 25-55 27z" />
      <path fill="#0e1225" d="M15 81 60 60l45 21-45 22z" />
      <g stroke="#121122" strokeWidth="3" strokeLinejoin="round" fill={rock}>
        <path d="M17 27 60 6l43 21v46L60 94 17 73Z" />
      </g>
      <g transform="matrix(1 .49 0 1 17 27)">
        <path fill="#121128" opacity=".18" d="M0 0h43v46H0z" />
        <path fill="#141329" opacity=".26" d="M0 6h8v6h10v7H6v6H0zm28 17h15v14H33v-8h-5zM5 34h12v12H5z" />
        <path fill="#fff" opacity=".24" d="M0 0h20v4H0zm12 15h6v4h-6zm12 23h10v6H24z" />
        {ore && <path fill={color} d="M22 5h9v4h5v6H25v-4h-3zM6 24h10v-4h6v8h-6v5H6zM31 31h6v6h-6z" />}
      </g>
      <g transform="matrix(1 -.49 0 1 60 48)">
        <path fill="#0b0928" opacity=".44" d="M0 0h43v46H0z" />
        <path fill="#080722" opacity=".32" d="M0 11h18v5h-6v10H0zm24 6h19v10H31v-5h-7zM8 38h19v8H8z" />
        <path fill="#fff" opacity=".15" d="M12 0h20v6H12zm15 32h10v7H27z" />
        {ore && <path fill={color} opacity=".86" d="M6 9h8v7H6zm12 14h11v6h-6v5H12v-7h6zM32 5h6v7h-6z" />}
      </g>
      <g transform="matrix(1 .49 -1 .49 60 6)">
        <path fill="#fff" opacity=".23" d="M0 0h43v43H0z" />
        <path fill="#16192f" opacity=".22" d="M0 5h14v10H0zm25 13h18v10H25zM6 29h11v10H6z" />
        {ore && <path fill={color} d="M6 10h10v8H6zm14 16h13v6h-7v5h-6zm12-22h6v9h-6z" />}
        <path fill="#fff" opacity=".5" d="M0 0h4v43H0zm0 40h43v3H0z" />
      </g>
      <path fill={color} d="M6 34h3v4h4v3H9v4H6v-4H2v-3h4zm92-26h3v4h4v3h-4v4h-3v-4h-4v-3h4zm11 46h4v4h-4zM24 9h4v4h-4z" />
    </svg>
  );
}
