import { getRouteApi } from '@tanstack/react-router';

import { TimecodeLink } from '@/modules/social/timecode-link';
import type { CommentControllerGetCommentsDataItem } from '@/shared/api/generated/ApiParams';
import { cn } from '@/shared/format/helpers';

const playerRoute = getRouteApi('/u/$playerId');

const TIMECODE = /^\d{1,3}(?::[0-5]\d){1,2}$/;
const LINKS = /(https?:\/\/[^\s<]*[^\s<.,!?;:'")\]]|<@\d+>|(?<![\d:])\d{1,3}(?::[0-5]\d){1,2}(?![\d:]))/i;

export function CommentContent({
   comment: { content, mentions, scoreId },
   className
}: {
   comment: Pick<CommentControllerGetCommentsDataItem, 'content' | 'mentions' | 'scoreId'>;
   className?: string;
}) {
   return (
      <p className={cn('text-foreground text-sm [overflow-wrap:anywhere] whitespace-pre-wrap', className)}>
         {content.split(LINKS).map((text, index) => {
            if (index % 2 === 1 && /^http/i.test(text)) {
               return (
                  <a
                     key={index}
                     href={text}
                     target="_blank"
                     rel="noopener noreferrer nofollow"
                     className="text-primary relative z-10 hover:underline"
                  >
                     {text}
                  </a>
               );
            }
            if (scoreId !== null && TIMECODE.test(text)) return <TimecodeLink key={index} scoreId={scoreId} timecode={text} />;

            const mention = mentions.find(({ id }) => text === `<@${id}>`);
            if (!mention) return text;
            return (
               <playerRoute.Link
                  key={index}
                  params={{ playerId: mention.id }}
                  className="bg-primary/25 hover:bg-primary/35 dark:text-primary dark:bg-primary/10 dark:hover:bg-primary/20 relative z-10 rounded px-1 font-medium transition-colors"
               >
                  @{mention.name}
               </playerRoute.Link>
            );
         })}
      </p>
   );
}
