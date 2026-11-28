import { useId } from 'react';
import { VISAGES_KAMI, type EmotionKami } from '../../../shared/kami-soul/personnalite';

const TRAITS: Record<EmotionKami, { bouche: string; sourcils: string; inclinaison: number }> = {
  douce: { bouche: 'M13 20 Q16 23 19 20', sourcils: 'M8 11 Q10 10 12 11 M20 11 Q22 10 24 11', inclinaison: 0 },
  joyeuse: { bouche: 'M12 19 Q16 21 20 19 Q19 26 15 24 Q13 23 12 19Z', sourcils: 'M8 10 Q10 8 12 9 M20 9 Q22 8 24 10', inclinaison: -4 },
  rassurante: { bouche: 'M13 21 Q16 22.5 19 20', sourcils: 'M8 12 Q11 12 13 10 M19 10 Q21 12 24 12', inclinaison: 5 },
  curieuse: { bouche: 'M15 20 Q16 19.5 18 20.5 Q17 23 15 20Z', sourcils: 'M8 11 Q11 10 13 11 M19 9 Q21 7 24 9', inclinaison: -7 },
  timide: { bouche: 'M14 20.5 Q15 22 16 20.8 Q17 22 18 20.5', sourcils: 'M8 12 Q10 13 13 12 M19 12 Q21 13 24 12', inclinaison: 6 },
  surprise: { bouche: 'M14.5 21 A1.6 2 0 1 0 17.7 21 A1.6 2 0 1 0 14.5 21', sourcils: 'M8 10 Q10 7 13 9 M19 9 Q22 7 24 10', inclinaison: -2 },
};

/** Le portrait reste lisible en dehors du Canvas, y compris dans une ancienne bulle. */
export function PortraitPlanete({ emotion = 'douce', parle = false, calme = false }: { emotion?: EmotionKami; parle?: boolean; calme?: boolean }) {
  const id = useId();
  const trait = TRAITS[emotion];
  const visage = VISAGES_KAMI[emotion];
  const [dx, dy] = visage.regard ?? [0, 0];
  const yeuxClos = calme || emotion === 'joyeuse' || emotion === 'timide';
  return <svg viewBox="0 0 32 32" data-emotion={emotion} data-calme={calme} data-parle={parle} aria-hidden="true">
    <defs><radialGradient id={id} cx=".35" cy=".28" r=".8"><stop stopColor="#fff6fc"/><stop offset=".55" stopColor="#f5b8db"/><stop offset="1" stopColor="#ad97e5"/></radialGradient></defs>
    <circle cx="16" cy="16" r="14.5" fill={'url(#'+id+')'} stroke="#b395c3" strokeWidth=".7"/>
    <g className="kami-petit-visage" style={{ transform: 'rotate('+trait.inclinaison+'deg)' }}>
      <g fill="#ef76a6" opacity={emotion === 'timide' ? .93 : .55}><ellipse cx="8.4" cy="19.4" rx={emotion==='timide'?3:2.4} ry="1.5"/><ellipse cx="23.6" cy="19.4" rx={emotion==='timide'?3:2.4} ry="1.5"/></g>
      <path d={trait.sourcils} fill="none" stroke="#614364" strokeLinecap="round" strokeWidth="1.25"/>
      {yeuxClos ? <path d={emotion==='joyeuse'?'M8.5 16 Q10.5 12 12.5 16 M19.5 16 Q21.5 12 23.5 16':'M8.5 16 Q10.5 18 12.5 16 M19.5 16 Q21.5 18 23.5 16'} fill="none" stroke="#362548" strokeLinecap="round" strokeWidth="1.8"/>
        : <g transform={`translate(${dx * 2} ${dy * 2})`}>{[10.8,21.2].map(x=><g key={x}><ellipse cx={x} cy="15.3" rx="1.9" ry={2.45 * visage.yeux} fill="#352449"/><circle cx={x-.55} cy="14.4" r=".67" fill="#fff"/></g>)}</g>}
      <path d={parle ? 'M14 20 Q16 19 18 20 Q18 24 16 24 Q14 24 14 20Z' : trait.bouche} fill={parle || ['joyeuse','surprise','curieuse'].includes(emotion)?'#774257':'none'} stroke="#492c54" strokeWidth="1.15" strokeLinejoin="round" strokeLinecap="round"/>
    </g>
    {(emotion==='joyeuse' || emotion==='timide') && !calme && <g className="kami-fleur-bulle" transform="translate(25 7)">
      {[0,72,144,216,288].map(angle=><ellipse key={angle} cx="0" cy="-2.6" rx="1.3" ry="2.1" transform={'rotate('+angle+')'} fill="#fff1f6" stroke="#a95484" strokeWidth=".6"/>)}
      <circle r="1.4" fill="#fbd897"/>
    </g>}
  </svg>;
}
