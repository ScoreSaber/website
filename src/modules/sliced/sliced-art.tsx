import { useId, type CSSProperties, type SVGProps } from 'react';

import { cx } from 'class-variance-authority';

type Point = [number, number];
type Corner = (lift: number) => [Point, Point, Point, Point];
type Column = { i: number; j: number; h: number; className?: string; w?: number; opacity?: number; props?: SVGProps<SVGGElement> };
type Swatch = { key: string; value: number; swatch: string; text?: string };

const HEAT_LEVELS = [0.08, 0.38, 0.68, 1];

export function Sky({
   rows,
   active,
   columnProps
}: {
   rows: { values: number[]; className: string }[];
   active: number | null;
   columnProps: (index: number, row: number) => SVGProps<SVGGElement>;
}) {
   return (
      <IsoColumns
         className="w-[64%]"
         columns={rows.flatMap((row, r) =>
            row.values.map((value, i) => ({
               i: i * 1.45,
               j: r * 1.12,
               h: 0.3 + value * 4.2,
               className: i === active ? 'text-white' : row.className,
               props: columnProps(i, r)
            }))
         )}
      />
   );
}

export function Field({ place }: { place: number }) {
   const cells = Array.from({ length: 100 }, (_, n) => ({ i: Math.floor(n / 10), j: n % 10 })).toSorted(
      (a, b) => a.i + a.j - (b.i + b.j) || a.i - b.i
   );

   return (
      <IsoColumns
         className="w-[62%]"
         columns={cells.map((cell, n) => ({
            ...cell,
            w: 0.84,
            h: 0.25 + 3.4 * (1 - n / 99) ** 1.6,
            className: n === place - 1 ? 'text-white' : undefined,
            opacity: n < place ? 1 : 0.42
         }))}
      />
   );
}

export function Cubes({ seed, slab }: { seed: number; slab: number }) {
   const next = random(seed);
   const cubes = Array.from({ length: 9 }, () => {
      const x = 38 + 58 * next();
      const size = 1.3 + 3.2 * next() * (x / 100);
      const y = slab + 9 - 0.18 * x + 2 + size + 11 * next() * (x / 100) ** 2;
      const corner: Corner = (z) => [
         [x, y - size - z],
         [x + 0.866 * size, y - 0.5 * size - z],
         [x, y - z],
         [x - 0.866 * size, y - 0.5 * size - z]
      ];
      return { key: `${x}:${y}`, corner, size };
   });

   return (
      <svg className="text-tone absolute inset-0 z-1 size-full" viewBox="0 0 100 177.78" preserveAspectRatio="xMidYMin slice" aria-hidden>
         {cubes.map((cube) => (
            <Faces key={cube.key} corner={cube.corner} lift={cube.size} />
         ))}
      </svg>
   );
}

export function Seg({ value, average, className }: { value: number; average?: number | null; className?: string }) {
   return (
      <div className={cx('flex h-6 gap-0.7', className)}>
         {Array.from({ length: 25 }, (_, n) => (
            <span
               key={n}
               className={cx(
                  'flex-1',
                  (n + 0.5) * 4 <= value ? 'bg-tone' : 'bg-dither',
                  average != null &&
                     Math.floor(average / 4) === n &&
                     'outline-(length:--sliced-frame) -outline-offset-(length:--sliced-frame) outline-white'
               )}
            />
         ))}
      </div>
   );
}

export function Heat({ from, plays, landscape = false }: { from: string; plays: number[]; landscape?: boolean }) {
   const busy = plays.filter((count) => count > 0).toSorted((a, b) => a - b);
   const cap = busy[Math.floor(busy.length * 0.9)] ?? 1;
   const lead = (new Date(from).getUTCDay() + 6) % 7;

   return (
      <div className={cx('grid grid-flow-col grid-rows-7', landscape ? 'gap-0.12' : 'gap-0.32')} aria-hidden>
         {Array.from({ length: lead }, (_, n) => (
            <span key={`lead-${n}`} className="aspect-square opacity-0" />
         ))}
         {plays.map((count, day) => {
            const style: CSSProperties & { '--level': number } = { '--level': HEAT_LEVELS[count && Math.min(3, Math.ceil((3 * count) / cap))] };
            return <span key={day} className="bg-tone aspect-square opacity-(--level)" style={style} />;
         })}
      </div>
   );
}

export function Bars({ values }: { values: number[] }) {
   const top = Math.max(...values, 1);
   return (
      <div className="gap-0.7 border-sliced-fg mt-2.5 flex h-20 items-end border-b-(length:--sliced-rule)" aria-hidden>
         {values.map((value, n) => {
            const style: CSSProperties & { '--bar': string } = { '--bar': `${(100 * value) / top}%` };
            return <span key={n} className={cx('h-(--bar) flex-1', value === top ? 'bg-tone' : 'bg-sliced-bar')} style={style} />;
         })}
      </div>
   );
}

export function Stair({ values }: { values: number[] }) {
   const dither = useId();
   const low = Math.min(...values);
   const span = Math.max(...values) - low || 1;
   const width = 100 / values.length;
   const ys = values.map((value) => Math.round(40 - (36 * (value - low)) / span));
   const line = ys.map((y, n) => `${n ? 'V' : 'M0,'}${y}H${((n + 1) * width).toFixed(1)}`).join('');

   return (
      <svg className="text-tone block w-full [shape-rendering:crispEdges]" viewBox="0 0 100 46" aria-hidden>
         <pattern id={dither} width="2" height="2" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="currentColor" />
            <rect x="1" y="1" width="1" height="1" fill="currentColor" />
         </pattern>
         <path d={`${line}V46H0Z`} fill={`url(#${dither})`} opacity=".55" />
         <path d={line} fill="none" stroke="currentColor" strokeWidth="1.6" className="text-tone-light" />
         <rect x={100 - 4.4} y={ys[ys.length - 1] - 2.2} width="4.4" height="4.4" className="fill-white" />
      </svg>
   );
}

export function Split({ parts }: { parts: Swatch[] }) {
   return (
      <div className={cx('mb-2 flex gap-0.8 font-pixel text-sliced-key uppercase', parts.some((part) => part.text) ? 'h-6' : 'h-4')}>
         {parts.map((part) => {
            const style: CSSProperties & { '--share': number } = { '--share': part.value };
            return (
               <span
                  key={part.key}
                  className={cx('grid flex-(--share) place-items-center overflow-hidden whitespace-nowrap text-sliced-bg', part.swatch)}
                  style={style}
               >
                  {part.text}
               </span>
            );
         })}
      </div>
   );
}

export function Keys({ keys, centred = false }: { keys: { key: string; label: string; swatch: string }[]; centred?: boolean }) {
   return (
      <div className={cx('flex flex-wrap gap-x-3.5 gap-y-1 font-pixel font-medium text-sliced-key uppercase', centred && 'justify-center')}>
         {keys.map((key) => (
            <span key={key.key}>
               <span className={cx('mr-1.3 inline-block size-2.2', key.swatch)} />
               {key.label}
            </span>
         ))}
      </div>
   );
}

function IsoColumns({ columns, className }: { columns: Column[]; className: string }) {
   const at = (i: number, j: number, z: number): Point => [(i - j) * 0.866, (i + j) * 0.5 - z];
   const drawn = columns
      .toSorted((a, b) => a.i + a.j - (b.i + b.j))
      .map((column) => {
         const { i, j, w = 1 } = column;
         const corner: Corner = (z) => [at(i, j, z), at(i + w, j, z), at(i + w, j + w, z), at(i, j + w, z)];
         return { column, corner, points: [...corner(column.h), ...corner(0)] };
      });
   const xs = drawn.flatMap((entry) => entry.points.map((point) => point[0]));
   const ys = drawn.flatMap((entry) => entry.points.map((point) => point[1]));
   const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
   const viewBox = `${minX - 0.1} ${minY - 0.1} ${Math.max(...xs) - minX + 0.2} ${Math.max(...ys) - minY + 0.2}`;

   return (
      <svg className={cx('block self-center text-tone', className)} viewBox={viewBox} aria-hidden={!columns.some((column) => column.props)}>
         {drawn.map(({ column, corner }) => (
            <g key={`${column.i}:${column.j}`} {...column.props} className={cx(column.className, column.props?.className)}>
               <Faces corner={corner} lift={column.h} opacity={column.opacity} />
            </g>
         ))}
      </svg>
   );
}

function Faces({ corner, lift, opacity = 1 }: { corner: Corner; lift: number; opacity?: number }) {
   const [back, right, front, left] = corner(lift);
   const [, rightBase, frontBase, leftBase] = corner(0);
   const faces: [Point[], string | null, number][] = [
      [[left, front, frontBase, leftBase], null, 0],
      [[front, right, rightBase, frontBase], '#000', 0.36],
      [[back, right, front, left], '#fff', 0.3]
   ];

   return faces.map(([points, shade, shadeOpacity]) => {
      const list = pointList(points);
      return (
         <g key={list}>
            <polygon points={list} fill="currentColor" opacity={opacity} />
            {shade && <polygon points={list} fill={shade} opacity={shadeOpacity * opacity} />}
         </g>
      );
   });
}

function pointList(points: Point[]) {
   return points.map((point) => point.map((n) => n.toFixed(2)).join(',')).join(' ');
}

function random(seed: number) {
   let state = seed;
   return () => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return state / 2147483648;
   };
}
