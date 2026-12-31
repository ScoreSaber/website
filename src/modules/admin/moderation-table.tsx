'use client';

import { Link, linkOptions } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';
import { z } from 'zod';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { PlayerName } from '@/modules/social/player-name';
import type { ModerationControllerGetPlayerReportsDataItem } from '@/shared/api/generated/ApiParams';
import { Pagination } from '@/shared/components/pagination';

export const MODERATION_PAGE_SIZE = 25;

export const moderationSearchSchema = z.object({
   page: z.coerce.number().int().positive().optional().catch(undefined),
   status: z.literal('handled').optional().catch(undefined)
});

export const moderationLogSearchSchema = moderationSearchSchema.pick({ page: true }).extend({
   show: z.enum(['banned', 'silenced']).optional().catch(undefined)
});

type ModerationSearch = z.output<typeof moderationSearchSchema>;
type ModerationLogSearch = z.output<typeof moderationLogSearchSchema>;
type Player = ModerationControllerGetPlayerReportsDataItem['player'];

interface ModerationTableProps {
   to: '/admin/comments' | '/admin/reports' | '/admin/log';
   title: string;
   columns: string[];
   search: ModerationSearch | ModerationLogSearch;
   totalItems: number;
   emptyLabel: string;
   filter?: React.ReactNode;
   children: React.ReactNode;
}

export function ModerationTable({ to, title, columns, search, totalItems, emptyLabel, filter, children }: ModerationTableProps) {
   return (
      <section className="flex flex-col gap-3">
         <div className="flex min-h-9 items-center justify-between gap-3">
            <h2 className="font-semibold">{title}</h2>
            {filter}
         </div>
         <div className="overflow-hidden rounded-md border">
            <Table inset className="min-w-180">
               <TableHeader>
                  <TableRow>
                     {columns.map((column) => (
                        <TableHead key={column} muted>
                           {column}
                        </TableHead>
                     ))}
                  </TableRow>
               </TableHeader>
               <TableBody className="[&_td]:align-top">
                  {totalItems === 0 ? (
                     <TableRow>
                        <TableCell colSpan={columns.length} variant="empty">
                           {emptyLabel}
                        </TableCell>
                     </TableRow>
                  ) : (
                     children
                  )}
               </TableBody>
            </Table>
         </div>
         <Pagination
            currentPage={search.page ?? 1}
            totalItems={totalItems}
            pageSize={MODERATION_PAGE_SIZE}
            getPageLocation={(page) => linkOptions({ to, search: { ...search, page } })}
         />
      </section>
   );
}

export function ReportStatusFilter({ to, status }: { to: '/admin/comments' | '/admin/reports'; status: ModerationSearch['status'] }) {
   const t = useTranslations('admin.moderation');

   return (
      <Tabs value={status ?? 'open'}>
         <TabsList>
            <TabsTrigger value="open" nativeButton={false} render={<Link to={to} resetScroll={false} />}>
               {t('open')}
            </TabsTrigger>
            <TabsTrigger value="handled" nativeButton={false} render={<Link to={to} search={{ status: 'handled' }} resetScroll={false} />}>
               {t('handled')}
            </TabsTrigger>
         </TabsList>
      </Tabs>
   );
}

export function LogFilter({ show }: { show: ModerationLogSearch['show'] }) {
   const t = useTranslations('admin.log.show');

   return (
      <Tabs value={show ?? 'all'}>
         <TabsList>
            <TabsTrigger value="all" nativeButton={false} render={<Link to="/admin/log" resetScroll={false} />}>
               {t('all')}
            </TabsTrigger>
            <TabsTrigger value="banned" nativeButton={false} render={<Link to="/admin/log" search={{ show: 'banned' }} resetScroll={false} />}>
               {t('banned')}
            </TabsTrigger>
            <TabsTrigger value="silenced" nativeButton={false} render={<Link to="/admin/log" search={{ show: 'silenced' }} resetScroll={false} />}>
               {t('silenced')}
            </TabsTrigger>
         </TabsList>
      </Tabs>
   );
}

export function PlayerCell({ player }: { player: Player }) {
   return (
      <TableCell>
         <span className="flex items-center gap-2">
            <PlayerAvatar src={player.avatar} version={player.avatarVersion} alt={player.name} width={20} height={20} />
            <PlayerName player={player} className="max-w-36 font-medium" />
         </span>
      </TableCell>
   );
}

export function ReportsCell({ reports }: { reports: { id: number; reason: string; details: string; player: Player }[] }) {
   return (
      <TableCell className="whitespace-normal">
         <ul className="flex flex-col gap-1.5">
            {reports.map((report) => (
               <li key={report.id}>
                  {report.reason} <span className="text-muted-foreground">·</span>{' '}
                  <PlayerName player={report.player} className="max-w-36 font-normal" />
                  {report.details && (
                     <p className="text-muted-foreground max-w-sm text-xs [overflow-wrap:anywhere] whitespace-pre-wrap">{report.details}</p>
                  )}
               </li>
            ))}
         </ul>
      </TableCell>
   );
}
