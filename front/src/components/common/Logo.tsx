/** Logo provisoire (part de fromage) : à remplacer par l'identité graphique définitive. */
export function Logo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Logo Ça fond !">
      <path d="M4 38 L48 14 Q58 12 60 22 V38 Z" fill="#F7CB63" />
      <path d="M4 38 H60 V50 a4 4 0 0 1-4 4 H8 a4 4 0 0 1-4-4 Z" fill="#F2B52E" />
      <circle cx="46" cy="25" r="3" fill="#D99A12" />
      <circle cx="30" cy="30" r="2" fill="#D99A12" />
      <circle cx="18" cy="46" r="3.5" fill="#D99A12" />
      <circle cx="38" cy="45" r="2.5" fill="#D99A12" />
      <circle cx="52" cy="44" r="2" fill="#D99A12" />
    </svg>
  );
}
