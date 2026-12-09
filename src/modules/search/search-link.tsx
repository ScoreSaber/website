'use client';

import { useOmniSearch } from '@/modules/search/search-provider';
import { cn } from '@/shared/format/helpers';

type NameSegment = { type: 'name' | 'separator'; text: string; offset: number };

// splitCommas: safe for mapper lists, too aggressive for song authors like "Tyler, The Creator"
export function LinkedNames({
   name,
   splitCommas = false,
   className,
   linkClassName
}: {
   name: string;
   splitCommas?: boolean;
   className?: string;
   linkClassName?: string;
}) {
   const segments = parseNames(name, splitCommas);

   if (segments.length === 1 && segments[0].type === 'name') {
      return (
         <SearchLink query={segments[0].text} className={cn(className, linkClassName)}>
            {segments[0].text}
         </SearchLink>
      );
   }

   return (
      <span className={className}>
         {segments.map((seg) =>
            seg.type === 'name' ? (
               <SearchLink key={`${seg.type}-${seg.offset}-${seg.text}`} query={seg.text} className={linkClassName}>
                  {seg.text}
               </SearchLink>
            ) : (
               <span key={`${seg.type}-${seg.offset}-${seg.text}`}>{seg.text}</span>
            )
         )}
      </span>
   );
}

function SearchLink({ query, children, className }: { query: string; children: React.ReactNode; className?: string }) {
   const { openWithQuery } = useOmniSearch();

   return (
      <button
         type="button"
         onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openWithQuery(query);
         }}
         className={cn('text-foreground inline cursor-pointer font-semibold transition-colors', className)}
      >
         {children}
      </button>
   );
}

function parseNames(input: string, splitCommas: boolean) {
   const pattern = splitCommas ? /(,\s+|\s+&\s+|\s+vs\.\s+|\s+feat\.\s+|\s+[xX]\s+)/ : /(\s+&\s+|\s+vs\.\s+|\s+feat\.\s+|\s+[xX]\s+)/;

   const toSegments = (text: string, offset = 0): NameSegment[] => {
      let cursor = 0;
      return text.split(pattern).flatMap((part, i): NameSegment[] => {
         const partOffset = cursor;
         cursor += part.length;
         return part ? [{ type: i % 2 === 0 ? 'name' : 'separator', text: part, offset: offset + partOffset }] : [];
      });
   };

   const featMatch = input.match(/\s*\(feat\.\s+(.+?)\)\s*$/i);
   const featOffset = featMatch?.index ?? input.length;
   const segments = toSegments(input.slice(0, featOffset));

   if (featMatch) {
      segments.push({ type: 'separator', text: ' (feat. ', offset: featOffset }, ...toSegments(featMatch[1], featOffset + ' (feat. '.length), {
         type: 'separator',
         text: ')',
         offset: input.length - 1
      });
   }

   return segments;
}
