// Ikoni ya sauti kwa SVG, si emoji.
// SABABU: emoji hutegemea fonti ya kifaa. Kuna vifaa (na kivinjari
// cha ujenzi) visivyo nayo — mtumiaji anaona kisanduku kitupu.
// SVG inachorwa na kivinjari chenyewe, kila mahali.
import React from 'react';

export default function IkoniSauti({ kimya, size = 16, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      {kimya
        ? <><path d="m23 9-6 6" /><path d="m17 9 6 6" /></>
        : <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a9 9 0 0 1 0 14" /></>}
    </svg>
  );
}
