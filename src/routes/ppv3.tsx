import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/ppv3')({
   beforeLoad: () => {
      throw redirect({ to: '/rankings', search: { page: 1 } });
   }
});
