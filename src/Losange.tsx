// Case à cocher en losange (design « Nuit émeraude »).
export default function Losange({ coche }: { coche: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      {coche ? (
        <>
          <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" fill="var(--or)" />
          <path d="M8 12.3l2.8 2.8L16.2 9.5" fill="none" stroke="var(--vert-nuit)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)" fill="none" stroke="var(--or)" strokeWidth="1.6" />
      )}
    </svg>
  )
}
