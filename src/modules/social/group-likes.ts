import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';

export function groupLikes(items: FeedControllerGetFeedDataItem[]) {
   const grouped: FeedControllerGetFeedDataItem[] = [];

   for (const item of items) {
      const isLike = item.type === 'commentLike' || item.type === 'scoreLike';
      const group =
         isLike && grouped.find(({ type, comment, score }) => type === item.type && comment?.id === item.comment?.id && score?.id === item.score?.id);

      if (group) group.others += 1;
      else grouped.push({ ...item });
   }

   return grouped;
}
