import { type CSSProperties, useEffect, useRef } from 'react';

const stepOffsets = [0, 22, 45, 72, 105, 146, 194];

const cubes = [
   { href: '#ppv3-void', x: 174, y: 101, scale: 0.42 },
   { href: '#ppv3-void', x: 552, y: 97, scale: 0.24 },
   { href: '#ppv3-void', x: 224, y: 210, scale: 0.29 },
   { href: '#ppv3-cube', x: 464, y: 344, scale: 0.93 },
   { href: '#ppv3-cube', x: 392, y: 423, scale: 0.29 },
   { href: '#ppv3-void', x: 222, y: 63, scale: 0.17 },
   { href: '#ppv3-void', x: 487, y: 234, scale: 0.23 },
   { href: '#ppv3-cube', x: 521, y: 317, scale: 0.31 },
   { href: '#ppv3-cube', x: 332, y: 397, scale: 0.41 },
   { href: '#ppv3-cube', x: 76, y: 338, scale: 0.71 },
   { href: '#ppv3-void', x: 512, y: 141, scale: 0.67 },
   { href: '#ppv3-cube', x: 561, y: 366, scale: 0.5 },
   { href: '#ppv3-cube', x: 279, y: 469, scale: 0.24 },
   { href: '#ppv3-cube', x: 38, y: 399, scale: 0.26 }
];

export function RealmPortal() {
   const glitch = useRef<SVGGElement>(null);

   useEffect(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      const loader = document.getElementById('app-preloader');
      let timer: number | undefined;
      let previous = 0;

      function flicker() {
         if (glitch.current && !document.hidden && !reduced.matches) {
            const lines = Array.from(glitch.current.children);
            const counts = [1, 2, 3].filter((count) => count !== previous);
            const count = previous === 0 ? lines.length : counts[Math.floor(Math.random() * counts.length)];
            previous = count;

            const offset = Math.random() < 0.5 ? 12 : -12;
            for (let i = 0; i < count; i++) {
               const [line] = lines.splice(Math.floor(Math.random() * lines.length), 1);
               line.animate(
                  { transform: [`translateX(${offset}px)`, `translateX(${-offset / 2}px)`, 'translateX(3px)'], opacity: [1, 1] },
                  { duration: 150, easing: 'steps(3, jump-none)' }
               );
            }
         }
         timer = window.setTimeout(flicker, 1400 + Math.random() * 2300);
      }
      if (loader && getComputedStyle(loader).visibility === 'visible') {
         loader.addEventListener('transitionend', flicker, { once: true });
      } else {
         flicker();
      }
      return () => {
         loader?.removeEventListener('transitionend', flicker);
         window.clearTimeout(timer);
      };
   }, []);

   return (
      <svg
         className="ppv3-portal pointer-events-none absolute top-37/100 -translate-1/2 select-none portrait:top-53/100 portrait:left-61/100"
         aria-hidden
         viewBox="0 0 640 512"
         fill="currentColor"
      >
         <defs>
            <g id="ppv3-step">
               <path d="M0 0 140 70 118 81 -22 11Z" className="fill-ppv3-lit" />
               <path d="M-22 11 118 81v11L-22 22Z" className="fill-sliced-yellow" />
               <path d="M140 70 118 81v11l22-11Z" className="fill-ppv3-shadow" />
            </g>
            <g id="ppv3-cube">
               <path d="M0 0 32 16 0 32 -32 16Z" className="fill-ppv3-lit" />
               <path d="M-32 16 0 32V64L-32 48Z" className="fill-sliced-yellow" />
               <path d="M0 32 32 16V48L0 64Z" className="fill-ppv3-shadow" />
            </g>
            <g id="ppv3-void">
               <path d="M0 0 32 16V48L0 64 -32 48V16Z" />
               <path d="M0 0 32 16 0 32 -32 16Z" className="fill-ppv3-dark-top" />
               <path d="M-32 16 0 32V64L-32 48Z" className="fill-ppv3-dark-side" />
            </g>
            <pattern id="ppv3-pixels" patternUnits="userSpaceOnUse" width="10" height="10">
               <path className="fill-sliced-yellow" d="M0 0h5v5H0zM5 5h5v5H5z" />
            </pattern>
            <g id="ppv3-door">
               <path d="M280 222V32l32-16 140 70v190l-32 16Z" />
               <path d="M280 32 312 16 452 86 420 102Z" className="fill-ppv3-lit" />
               <path d="M420 102 452 86V276L420 292Z" className="fill-ppv3-shadow" />
               <g transform="matrix(1 .5 0 1 280 32)">
                  <path d="M0 0H140V190H0Z" />
                  <path d="M8 190V8H132V190H127V13H13V190Z" className="fill-sliced-yellow" />
                  <path d="M14 188V14H126V188H114V26H26V188Z" fill="url(#ppv3-pixels)" opacity=".33" />
                  <path d="M60 62h20v6h6v6h6v24h-6v6h-8v10h4v12h5v10H53v-10h5v-12h4v-10h-8v-6h-6V74h6v-6h6Z" className="fill-sliced-yellow" />
                  <path d="M14 170h6v6h-6zM20 182h6v6h-6zM29 177h5v5h-5zM111 173h4v4h-4z" className="fill-sliced-yellow" />
               </g>
            </g>
            <clipPath id="ppv3-upper">
               <rect x="250" y="116" width="230" height="6" />
            </clipPath>
            <clipPath id="ppv3-lower">
               <rect x="250" y="208" width="230" height="9" />
            </clipPath>
         </defs>
         <path d="M111 192h6v6h-6zM207 165h11v11h-11zM365 14h10v10h-10zM485 114h5v5h-5zM552 191h10v10h-10z" />
         <use href="#ppv3-door" />
         <g ref={glitch}>
            <path opacity="0" d="M410 89h48v5h-48z" />
            <g opacity="0">
               <use href="#ppv3-door" clipPath="url(#ppv3-upper)" />
               <path d="M244 116h40v6h-40z" />
               <path d="M398 114h36v5h-36z" className="fill-sliced-yellow" />
            </g>
            <g opacity="0">
               <use href="#ppv3-door" clipPath="url(#ppv3-lower)" />
               <path d="M248 208h24v9h-24zM225 212h15v5h-15z" />
               <path d="M382 215h36v5h-36z" className="fill-sliced-yellow" />
            </g>
            <path opacity="0" d="M326 265h23v5h-23z" className="fill-sliced-yellow" />
         </g>
         {stepOffsets.map((distance) => (
            <use key={distance} href="#ppv3-step" x={280 - distance} y={222 + distance} />
         ))}
         <path
            d="M442 436h8v8h-8zM411 376h6v6h-6zM551 293h9v9h-9zM545 423h15v5h-15zM236 458h18v7h-18zM318 435h6v6h-6z"
            className="fill-sliced-yellow"
         />
         <g>
            {cubes.map(({ href, x, y, scale }, i) => {
               const style: CSSProperties & { '--cube': number } = { '--cube': i };
               return (
                  <g key={x} className="motion-safe:ppv3-drift origin-center" style={style}>
                     <use href={href} transform={`translate(${x} ${y}) scale(${scale})`} />
                  </g>
               );
            })}
         </g>
      </svg>
   );
}
