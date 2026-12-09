import type { ReactNode } from 'react';
import type { Fantasia } from '@/lib/fantasias';

const T = '#16233a';
// Cada fantasia tem até três camadas: corpo (atrás dos braços), cabeca (antes da boca) e frente (por cima de tudo).
// `mao` é o objeto segurado; sobe junto com o braço quando o Calu está empolgado.
type Camadas = { corpo?: ReactNode; cabeca?: ReactNode; frente?: ReactNode; mao?: ReactNode; maoE?: ReactNode };

const oculos = (cor = T) => (
  <g fill="#fff" fillOpacity=".22" stroke={cor} strokeWidth="4.5"><circle cx="72" cy="66" r="22" /><circle cx="128" cy="66" r="22" /><path d="M94 64 Q100 58 106 64" fill="none" /><path d="M50 62 L40 56 M150 62 L160 56" fill="none" strokeLinecap="round" /></g>
);
const boina = (cor: string) => (
  <g><ellipse cx="102" cy="42" rx="54" ry="17" transform="rotate(-8 102 42)" fill={cor} /><ellipse cx="102" cy="42" rx="54" ry="17" transform="rotate(-8 102 42)" fill="url(#calu-luz)" /><circle cx="116" cy="26" r="4.5" fill={cor} stroke="#00000022" /></g>
);

// Coroa de louros: folhas ao longo do contorno da cabeça (elipse 100,82 / 61x48), abertas no topo onde fica a crista.
const louros = (
  <g>{[170, 150, 130, 110, 70, 50, 30, 10].map(t => {
    const r = t * Math.PI / 180, x = 100 + Math.cos(r) * 62, y = 82 - Math.sin(r) * 49;
    return <ellipse key={t} cx={x} cy={y} rx="9" ry="4" transform={`rotate(${-(t + 90)} ${x} ${y})`} fill="#7bb661" stroke="#4d8a3a" strokeWidth="1.6" />;
  })}</g>
);

export const CAMADAS: Record<Fantasia, Camadas> = {
  geografia: {
    maoE: (<g><path d="M44 140 L58 136 L72 142 L86 138 L86 170 L72 174 L58 168 L44 172 Z" fill="#f3e2b3" stroke="#b08a4a" strokeWidth="2.5" strokeLinejoin="round" /><path d="M58 136 V168 M72 142 V174" stroke="#b08a4a" strokeWidth="1.8" /><path d="M50 160 Q58 150 66 158 T80 152" fill="none" stroke="#e0453a" strokeWidth="2.2" strokeDasharray="3 3" /><path d="M75 150 l5 5 m0 -5 l-5 5" stroke="#e0453a" strokeWidth="2.4" strokeLinecap="round" /></g>),
    frente: (
      <g>
        <ellipse cx="100" cy="46" rx="68" ry="12" fill="#c9a36a" stroke="#a9834a" strokeWidth="2" />
        <path d="M64 46 Q64 10 100 10 Q136 10 136 46 Z" fill="#d9b77c" /><path d="M64 46 Q64 10 100 10 Q136 10 136 46 Z" fill="url(#calu-luz)" />
        <path d="M65 37 Q100 47 135 37 L136 45 Q100 55 64 45 Z" fill="#7a4a2b" />
      </g>
    ),
    mao: (<g><circle cx="141" cy="152" r="13" fill="#e9d8a6" stroke="#8a5a2b" strokeWidth="3.5" /><g className="fx-agulha"><path d="M141 143 L145 152 L141 161 L137 152 Z" fill="#e0453a" /><path d="M141 143 L137 152 L141 161" fill="#fff" fillOpacity=".8" /></g><circle cx="141" cy="152" r="2" fill={T} /></g>),
  },
  historia: {
    maoE: (<g><rect x="36" y="142" width="28" height="30" rx="4" fill="#8a4b2d" stroke="#5e3019" strokeWidth="2.5" /><rect x="40" y="146" width="20" height="22" rx="2" fill="#f3e2b3" /><path d="M44 152 H56 M44 158 H56 M44 164 H52" stroke="#a08040" strokeWidth="2" strokeLinecap="round" /></g>),
    corpo: (<g><path d="M60 122 Q100 150 140 122 L146 136 Q100 168 54 136 Z" fill="#f4efe0" stroke="#d6caa5" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="140" cy="126" r="5" fill="#ffd54a" stroke="#c99a00" strokeWidth="2" /></g>),
    frente: louros,
    mao: (<g><rect x="130" y="138" width="26" height="30" rx="5" fill="#f3e2b3" stroke="#b08a4a" strokeWidth="2.5" /><rect x="127" y="134" width="32" height="8" rx="4" fill="#e6cf92" stroke="#b08a4a" strokeWidth="2" /><rect x="127" y="164" width="32" height="8" rx="4" fill="#e6cf92" stroke="#b08a4a" strokeWidth="2" /><path d="M136 150 H150 M136 156 H148" stroke="#a08040" strokeWidth="2" strokeLinecap="round" /></g>),
  },
  filosofia: {
    maoE: (<g><rect x="38" y="144" width="30" height="26" rx="4" fill="#3b4a8f" stroke="#26306a" strokeWidth="2.5" /><rect x="42" y="148" width="22" height="3" rx="1.5" fill="#ffd54a" /><rect x="42" y="154" width="14" height="2.5" rx="1.2" fill="#9aa8e0" /></g>),
    cabeca: (<path d="M66 106 Q62 140 82 154 Q92 168 100 174 Q108 168 118 154 Q138 140 134 106 Q118 122 100 120 Q82 122 66 106 Z" fill="#f4f4f8" stroke="#c9cbd6" strokeWidth="2.5" strokeLinejoin="round" />),
    frente: (<g><g className="fx-lampada"><circle cx="168" cy="28" r="14" fill="#ffd54a" fillOpacity=".25" /></g><path transform="translate(0 -6)" d="M80 100 Q89 90 100 98 Q111 90 120 100 Q111 109 100 104 Q89 109 80 100 Z" fill="#f4f4f8" stroke="#c9cbd6" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="168" cy="28" r="10" fill="#ffd54a" stroke="#e0a800" strokeWidth="2" /><rect x="163" y="37" width="10" height="7" rx="2" fill="#9aa3b5" />{[[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0]].map(([a, b], i) => <path key={i} d={`M${168 + a * 15} ${28 + b * 15} l${a * 6} ${b * 6}`} stroke="#ffd54a" strokeWidth="2.5" strokeLinecap="round" />)}</g>),
  },
  sociologia: {
    frente: (<g>{oculos('#5b4a8a')}<g className="fx-flutua"><circle cx="170" cy="34" r="12" fill="#fff" stroke="#7a8aa5" strokeWidth="2.5" /><path d="M170 34 V22 A12 12 0 0 1 181 39 Z" fill="#ff9f43" /><path d="M170 34 L181 39 A12 12 0 0 1 163 44 Z" fill="#5b8def" /></g></g>),
    mao: (<g><rect x="129" y="136" width="28" height="36" rx="4" fill="#fff" stroke="#7a8aa5" strokeWidth="2.5" /><rect x="136" y="132" width="14" height="8" rx="3" fill="#7a8aa5" /><path d="M134 148 H152 M134 155 H152 M134 162 H146" stroke="#9aa8c0" strokeWidth="2.5" strokeLinecap="round" /></g>),
  },
  portugues: {
    maoE: (<g><path d="M36 150 Q50 144 62 150 V172 Q50 166 36 172 Z" fill="#fff" stroke="#8a6d3b" strokeWidth="2.5" strokeLinejoin="round" /><path d="M62 150 Q74 144 88 150 V172 Q74 166 62 172 Z" fill="#fff" stroke="#8a6d3b" strokeWidth="2.5" strokeLinejoin="round" /><path d="M42 158 Q50 156 56 158 M42 164 Q50 162 56 164 M68 158 Q76 156 82 158 M68 164 Q76 162 82 164" fill="none" stroke="#9aa8c0" strokeWidth="2" strokeLinecap="round" /></g>),
    frente: boina('#c0392b'),
    mao: (<g><path d="M143 172 Q150 140 170 108 Q172 138 156 160 Q150 168 143 172 Z" fill="#fff" stroke="#8a6d3b" strokeWidth="2.5" strokeLinejoin="round" /><path d="M143 172 Q156 140 170 108" fill="none" stroke="#8a6d3b" strokeWidth="2" /><path d="M143 172 L139 180" stroke={T} strokeWidth="3" strokeLinecap="round" /></g>),
  },
  ingles: {
    frente: (<g><path d="M38 80 Q38 24 100 24 Q162 24 162 80" fill="none" stroke="#2b2f4a" strokeWidth="9" strokeLinecap="round" /><rect x="28" y="64" width="18" height="36" rx="9" fill="#e0453a" stroke="#2b2f4a" strokeWidth="3" /><rect x="154" y="64" width="18" height="36" rx="9" fill="#e0453a" stroke="#2b2f4a" strokeWidth="3" /><path d="M36 100 Q40 118 62 120" fill="none" stroke="#2b2f4a" strokeWidth="3" strokeLinecap="round" /><circle cx="64" cy="120" r="4" fill="#2b2f4a" /><g className="fx-flutua"><rect x="150" y="6" width="38" height="24" rx="10" fill="#fff" stroke="#2b2f4a" strokeWidth="2.5" /><path d="M158 30 l-4 8 l12 -8" fill="#fff" stroke="#2b2f4a" strokeWidth="2.5" strokeLinejoin="round" /><text x="169" y="23" textAnchor="middle" fontSize="15" fontWeight="800" fill="#2b2f4a" fontFamily="system-ui,sans-serif">Hi!</text></g></g>),
  },
  matematica: {
    maoE: (<g><rect x="40" y="140" width="26" height="34" rx="4" fill="#3b4160" stroke="#26294a" strokeWidth="2.5" /><rect x="44" y="144" width="18" height="8" rx="2" fill="#bff0d0" /><g fill="#9aa3c7"><circle cx="48" cy="158" r="2.3" /><circle cx="53" cy="158" r="2.3" /><circle cx="58" cy="158" r="2.3" /><circle cx="48" cy="165" r="2.3" /><circle cx="53" cy="165" r="2.3" /><circle cx="58" cy="165" r="2.3" /></g></g>),
    frente: (<g>{oculos()}<g className="fx-flutua" fill="#5b8def" fontWeight="800" fontFamily="system-ui,sans-serif"><text x="166" y="34" fontSize="22">π</text><text x="34" y="26" fontSize="18" fill="#ff9f43">∑</text></g></g>),
    mao: (<g><path d="M134 174 L134 138 L170 174 Z" fill="#ffd54a" fillOpacity=".92" stroke="#b8860b" strokeWidth="3" strokeLinejoin="round" /><path d="M134 160 h6 M134 150 h6 M146 174 v-6 M158 174 v-6" stroke="#b8860b" strokeWidth="2" /></g>),
  },
  fisica: {
    frente: (<g><path d="M38 54 Q100 28 162 54" fill="none" stroke="#3b4a63" strokeWidth="10" strokeLinecap="round" /><ellipse cx="76" cy="44" rx="16" ry="13" fill="#8fd3ff" fillOpacity=".8" stroke="#2c3e57" strokeWidth="4" /><ellipse cx="124" cy="44" rx="16" ry="13" fill="#8fd3ff" fillOpacity=".8" stroke="#2c3e57" strokeWidth="4" /><g fill="none" stroke="#ff9f43" strokeWidth="2.5" className="fx-gira"><ellipse cx="172" cy="34" rx="14" ry="5.5" /><ellipse cx="172" cy="34" rx="14" ry="5.5" transform="rotate(60 172 34)" /><ellipse cx="172" cy="34" rx="14" ry="5.5" transform="rotate(120 172 34)" /></g><circle cx="172" cy="34" r="3.2" fill="#ff6b8b" /></g>),
  },
  quimica: {
    corpo: (<g><path d="M52 152 Q48 126 76 112 L100 138 L124 112 Q152 126 148 152 Q148 184 100 184 Q52 184 52 152 Z" fill="#fff" stroke="#cfd8e3" strokeWidth="3" strokeLinejoin="round" /><path d="M76 112 L100 138 L124 112" fill="none" stroke="#cfd8e3" strokeWidth="3" /><circle cx="100" cy="158" r="2.6" fill="#cfd8e3" /><circle cx="100" cy="171" r="2.6" fill="#cfd8e3" /></g>),
    frente: (<g><rect x="50" y="48" width="100" height="38" rx="18" fill="#cdeeff" fillOpacity=".38" stroke="#2c8fd1" strokeWidth="5" /><path d="M50 66 H36 M150 66 H164" stroke="#2c8fd1" strokeWidth="5" strokeLinecap="round" /></g>),
    mao: (<g><path d="M135 132 h12 v11 l11 19 q3 9 -6 9 h-22 q-9 0 -6 -9 l11 -19 z" fill="#e8f6ff" stroke="#6d8ea8" strokeWidth="2.5" strokeLinejoin="round" /><path d="M131 160 q10 -4 22 0 l5 5 q3 6 -4 6 h-24 q-7 0 -4 -6 z" fill="#5ad17a" /><circle cx="141" cy="150" r="2.4" fill="#fff" /><g className="fx-bolha" fill="#bff0d0"><circle cx="138" cy="148" r="2.5" /><circle cx="146" cy="142" r="2" /></g></g>),
  },
  biologia: {
    maoE: (<g><path d="M50 172 Q40 150 62 138 Q80 150 66 172 Z" fill="#4cc36b" stroke="#2f8f4a" strokeWidth="2.5" strokeLinejoin="round" /><path d="M56 170 Q58 154 62 142" fill="none" stroke="#2f8f4a" strokeWidth="2" /></g>),
    mao: (<g><circle cx="146" cy="146" r="14" fill="#cdeeff" fillOpacity=".55" stroke="#8a5a2b" strokeWidth="4" /><path d="M156 156 L170 172" stroke="#8a5a2b" strokeWidth="6" strokeLinecap="round" /></g>),
    frente: (<g className="fx-flutua"><g className="fx-asas"><ellipse cx="162" cy="38" rx="9" ry="5.5" transform="rotate(-25 162 38)" fill="#ff8fa3" /><ellipse cx="176" cy="36" rx="9" ry="5.5" transform="rotate(25 176 36)" fill="#ffb86b" /></g><path d="M169 36 v10" stroke={T} strokeWidth="2.5" strokeLinecap="round" /></g>),
  },
  artes: {
    maoE: (<g><path d="M40 156 Q40 138 62 138 Q86 138 84 156 Q82 172 66 170 Q56 168 60 160 Q50 168 40 156 Z" fill="#e8c9a0" stroke="#a9834a" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="52" cy="150" r="4" fill="#e0453a" /><circle cx="64" cy="146" r="4" fill="#ffd54a" /><circle cx="75" cy="152" r="4" fill="#3b6fd8" /></g>),
    frente: boina('#3b6fd8'),
    mao: (<g><path d="M141 170 L168 120" stroke="#8a5a2b" strokeWidth="5.5" strokeLinecap="round" /><path d="M165 126 L171 114 Q176 112 177 117 L170 128 Z" fill="#e0453a" /><circle cx="150" cy="176" r="0" /></g>),
    corpo: (<g><path d="M62 132 Q100 146 138 132 L136 140 Q100 154 64 140 Z" fill="#ff9f43" opacity=".0" /></g>),
  },
  edfisica: {
    maoE: (<g><circle cx="56" cy="156" r="16" fill="#ff9f43" stroke="#c96a12" strokeWidth="2.5" /><path d="M40 156 H72 M56 140 V172 M45 145 Q56 156 45 167 M67 145 Q56 156 67 167" fill="none" stroke="#c96a12" strokeWidth="2" /></g>),
    frente: (<g><path d="M40 58 Q100 36 160 58" fill="none" stroke="#ff4d6d" strokeWidth="11" strokeLinecap="round" /></g>),
    corpo: (<g><path d="M68 112 Q100 148 132 112" fill="none" stroke="#444c5e" strokeWidth="4.5" strokeLinecap="round" /><rect x="86" y="130" width="28" height="17" rx="8.5" fill="#ffd54a" stroke="#c99a00" strokeWidth="3" /><circle cx="94" cy="138.5" r="2.6" fill="#c99a00" /><rect x="110" y="134" width="12" height="7" rx="3" fill="#ffd54a" stroke="#c99a00" strokeWidth="2.5" /></g>),
  },
  formatura: {
    mao: (<g><rect x="128" y="146" width="34" height="14" rx="7" fill="#f3e2b3" stroke="#b08a4a" strokeWidth="2.5" /><path d="M145 146 v14" stroke="#e0453a" strokeWidth="4" /></g>),
    frente: (<g transform="translate(0 -9)"><path d="M38 38 L100 14 L162 38 L100 60 Z" fill="#2b2f4a" /><path d="M38 38 L100 14 L162 38 L100 60 Z" fill="url(#calu-luz)" /><path d="M72 49 V64 Q100 78 128 64 V49 L100 60 Z" fill="#3b4160" /><path d="M150 40 V68" stroke="#ffd54a" strokeWidth="3" /><circle cx="150" cy="71" r="4.5" fill="#ffd54a" /></g>),
  },
};
