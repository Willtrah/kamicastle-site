import { useEffect, useState } from 'react';

interface RectIndicateur {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

/**
 * Indicateur de navigation liquide (inspiré de res_002 « Dark Glass Sidebar whose accent bar stretches like liquid »)
 * + filtre optique SVG (#kami-verre-optique, inspiré de res_104).
 * Suit l’élément [aria-current="page"] de `nav.tabs` sur ordinateur comme sur mobile.
 */
export function RailLiquideIndicateur({ route }: { route: string }) {
  const [rect, setRect] = useState<RectIndicateur>({ x: 0, y: 0, w: 0, h: 0, visible: false });

  useEffect(() => {
    const mesurer = () => {
      const nav = document.querySelector<HTMLElement>('nav.tabs');
      const actif = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!nav || !actif) {
        setRect(r => (r.visible ? { ...r, visible: false } : r));
        return;
      }
      const nr = nav.getBoundingClientRect();
      const ar = actif.getBoundingClientRect();
      if (ar.width < 1 || ar.height < 1) return;
      setRect({
        x: Math.round(ar.left - nr.left),
        y: Math.round(ar.top - nr.top),
        w: Math.round(ar.width),
        h: Math.round(ar.height),
        visible: true,
      });
    };

    const raf = requestAnimationFrame(mesurer);
    window.addEventListener('resize', mesurer);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', mesurer);
    };
  }, [route]);

  return (
    <>
      <svg className="kami-filtres-optiques" aria-hidden="true" focusable="false">
        <defs>
          <filter id="kami-verre-optique" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.015 0.04" numOctaves="2" seed="7" result="onde" />
            <feDisplacementMap in="SourceGraphic" in2="onde" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <span
        className={`nav-liquide-pill${rect.visible ? ' est-visible' : ''}`}
        aria-hidden="true"
        style={{
          transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
          width: `${rect.w}px`,
          height: `${rect.h}px`,
        }}
      />
    </>
  );
}
