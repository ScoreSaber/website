'use client';

import type { ComponentProps, ForwardedRef } from 'react';

import { useLinkProps } from '@tanstack/react-router';

import { getReplayArcviewerUrl } from '@/shared/arcviewer-url';

interface ReplayLinkProps extends Omit<ComponentProps<'a'>, 'href' | 'ref'> {
   scoreId: number;
   ref?: ForwardedRef<Element>;
}

export function ReplayLink({ scoreId, ref, ...props }: ReplayLinkProps) {
   const linkProps = useLinkProps({ ...props, to: '/score/$scoreId', params: { scoreId } }, ref);

   return <a {...linkProps} href={getReplayArcviewerUrl({ scoreId: scoreId.toString() })} rel="noopener noreferrer" />;
}
