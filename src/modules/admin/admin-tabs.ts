import { Blocks, Flag, Medal, MessageSquareWarning, ScrollText, type LucideIcon } from 'lucide-react';

import Permissions from '@/shared/permissions';

type AdminTabKey = 'comments' | 'reports' | 'log' | 'badges' | 'versions';

interface AdminTab {
   key: AdminTabKey;
   to: `/admin/${AdminTabKey}`;
   icon: LucideIcon;
   permission: number;
}

const adminTabs: AdminTab[] = [
   { key: 'comments', to: '/admin/comments', icon: MessageSquareWarning, permission: Permissions.groups.COMMENT_MODERATION },
   { key: 'reports', to: '/admin/reports', icon: Flag, permission: Permissions.groups.PLAYER_MODERATION },
   { key: 'log', to: '/admin/log', icon: ScrollText, permission: Permissions.groups.PLAYER_MODERATION },
   { key: 'badges', to: '/admin/badges', icon: Medal, permission: Permissions.security.ADMIN },
   { key: 'versions', to: '/admin/versions', icon: Blocks, permission: Permissions.security.ADMIN }
];

export function getAdminTabs(permissions: number) {
   return adminTabs.filter((tab) => Permissions.checkPermissionNumber(permissions, tab.permission));
}
