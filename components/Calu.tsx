// Calu, o calango: mascote do Avança ENEM. SVG puro (leve, sem imagem), com humores para reagir ao que o aluno faz.
import type { Fantasia } from '@/lib/fantasias';
import { CAMADAS } from './CaluFantasias';
export type Humor = 'feliz' | 'empolgado' | 'pensativo' | 'triste' | 'sono';

const C = { corpo: '#58c36a', sombra: '#3da356', barriga: '#d9f6bd', crista: '#ff9f43', bochecha: '#ff8fa3', tinta: '#16233a', boca: '#8c2f45', lingua: '#ff6b8b', lagrima: '#7ecbff' };

function Brilho({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill="#ffd54a" />;
}

export function Calu({ humor = 'feliz', tamanho = 160, decorativo = false, anima = true, fantasia }: { humor?: Humor; tamanho?: number; decorativo?: boolean; anima?: boolean; fantasia?: Fantasia }) {
  const dormindo = humor === 'sono';
  const f = fantasia ? CAMADAS[fantasia] : undefined;
  const olhar = humor === 'pensativo' ? { x: 5, y: -5 } : humor === 'triste' ? { x: 0, y: 3 } : { x: 0, y: 1 };
  return (
    <svg viewBox="0 0 200 200" width={tamanho} height={tamanho} className={anima ? (humor === 'empolgado' ? 'calu calu-pula' : 'calu calu-bob') : 'calu'}
      role={decorativo ? undefined : 'img'} aria-hidden={decorativo ? true : undefined} aria-label={decorativo ? undefined : `Calu, o calango, ${humor === 'sono' ? 'dormindo' : humor}`}>
      <defs>
        <radialGradient id="calu-luz" cx="35%" cy="25%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#0b3d1a" stopOpacity=".22" /></radialGradient>
      </defs>
      <ellipse cx="100" cy="193" rx="62" ry="6" fill="#16233a" opacity=".13" className="calu-chao" />
      {/* rabo */}
      <g className="calu-rabo">
        <path d="M138 162 C190 168 198 124 172 119 C154 116 150 136 166 138" fill="none" stroke={C.corpo} strokeWidth="17" strokeLinecap="round" />
        <path d="M150 163 C186 166 190 134 172 128" fill="none" stroke={C.sombra} strokeWidth="4" strokeLinecap="round" opacity=".55" />
      </g>
      {/* pés */}
      {[66, 134].map(x => (
        <g key={x}>
          <ellipse cx={x} cy="178" rx="20" ry="10" fill={C.sombra} />
          {[-10, 0, 10].map(d => <circle key={d} cx={x + d} cy="184" r="4.2" fill={C.sombra} />)}
        </g>
      ))}
      {/* corpo e barriga */}
      <ellipse cx="100" cy="138" rx="51" ry="44" fill={C.corpo} />
      <ellipse cx="100" cy="138" rx="51" ry="44" fill="url(#calu-luz)" />
      <ellipse cx="100" cy="148" rx="30" ry="30" fill={C.barriga} className="calu-barriga" />
      {f?.corpo}
      {/* braços */}
      {humor === 'empolgado' ? (
        <>
          <g className="calu-braco-e"><ellipse cx="46" cy="112" rx="10" ry="18" transform="rotate(-38 46 112)" fill={C.corpo} /><circle cx="36" cy="95" r="7" fill={C.sombra} /></g>
          <g className="calu-braco-d"><ellipse cx="154" cy="112" rx="10" ry="18" transform="rotate(38 154 112)" fill={C.corpo} /><circle cx="164" cy="95" r="7" fill={C.sombra} /></g>
        </>
      ) : (
        <>
          <ellipse cx="53" cy="142" rx="10" ry="18" transform="rotate(18 53 142)" fill={C.corpo} />
          <ellipse cx="147" cy="142" rx="10" ry="18" transform="rotate(-18 147 142)" fill={C.corpo} />
          <circle cx="59" cy="158" r="7" fill={C.sombra} /><circle cx="141" cy="158" r="7" fill={C.sombra} />
        </>
      )}
      {/* crista */}
      <path d="M76 44 L84 18 L94 40 L104 12 L113 40 L124 20 L126 48 Z" fill={C.crista} stroke={C.crista} strokeWidth="5" strokeLinejoin="round" />
      {/* cabeça */}
      <ellipse cx="100" cy="82" rx="61" ry="48" fill={C.corpo} />
      <ellipse cx="100" cy="82" rx="61" ry="48" fill="url(#calu-luz)" />
      {/* olhos */}
      {dormindo ? (
        <>
          <path d="M55 68 Q72 84 89 68" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M111 68 Q128 84 145 68" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" />
        </>
      ) : (
        <g className="calu-olhos">
          <circle cx="72" cy="66" r="19" fill="#fff" /><circle cx="128" cy="66" r="19" fill="#fff" />
          <circle cx={73 + olhar.x} cy={68 + olhar.y} r="10" fill={C.tinta} /><circle cx={127 + olhar.x} cy={68 + olhar.y} r="10" fill={C.tinta} />
          <circle cx={77 + olhar.x} cy={63 + olhar.y} r="3.6" fill="#fff" /><circle cx={131 + olhar.x} cy={63 + olhar.y} r="3.6" fill="#fff" />
        </g>
      )}
      {/* sobrancelhas */}
      {humor === 'triste' && (<><path d="M54 46 L88 38" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" /><path d="M112 38 L146 46" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" /></>)}
      {humor === 'pensativo' && (<><path d="M56 40 Q72 30 88 38" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" /><path d="M112 46 L144 44" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" /></>)}
      {humor === 'empolgado' && (<><path d="M56 40 Q72 30 88 40" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" /><path d="M112 40 Q128 30 144 40" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" /></>)}
      {f?.cabeca}
      {/* narinas e bochechas */}
      <circle cx="93" cy="93" r="2" fill={C.sombra} /><circle cx="107" cy="93" r="2" fill={C.sombra} />
      <ellipse cx="48" cy="98" rx="10" ry="6" fill={C.bochecha} opacity=".75" /><ellipse cx="152" cy="98" rx="10" ry="6" fill={C.bochecha} opacity=".75" />
      {/* boca */}
      {humor === 'feliz' && <path d="M80 102 Q100 120 120 102" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" />}
      {humor === 'empolgado' && (<><path d="M76 100 Q100 136 124 100 Z" fill={C.boca} stroke={C.tinta} strokeWidth="4" strokeLinejoin="round" /><path d="M88 116 Q100 126 112 116 Q100 108 88 116Z" fill={C.lingua} /></>)}
      {humor === 'pensativo' && <path d="M86 108 Q98 104 114 108" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" />}
      {humor === 'triste' && <path d="M84 114 Q100 100 116 114" fill="none" stroke={C.tinta} strokeWidth="4.5" strokeLinecap="round" />}
      {dormindo && <path d="M90 106 Q100 112 110 106" fill="none" stroke={C.tinta} strokeWidth="4" strokeLinecap="round" />}
      {/* detalhes de humor */}
      {humor === 'triste' && <path d="M62 90 Q56 102 62 106 Q69 102 62 90Z" fill={C.lagrima} />}
      {humor === 'empolgado' && (<><Brilho x={18} y={52} r={9} /><Brilho x={184} y={60} r={7} /><Brilho x={30} y={28} r={5} /><Brilho x={172} y={26} r={6} /></>)}
      {dormindo && <g fill={C.tinta} fontFamily="system-ui, sans-serif" fontWeight="700"><text x="150" y="40" fontSize="22">z</text><text x="168" y="24" fontSize="16">z</text><text x="182" y="12" fontSize="11">z</text></g>}
      {f?.frente}
      {f?.maoE && <g className="calu-mao" transform={humor === 'empolgado' ? 'translate(-22 -62)' : undefined}>{f.maoE}</g>}
      {f?.mao && <g className="calu-mao" transform={humor === 'empolgado' ? 'translate(22 -64)' : undefined}>{f.mao}</g>}
    </svg>
  );
}
