import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { workspaces, workspaceMembers, projects } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { Sidebar } from '@/components/layout/Sidebar';
import { getServerT } from '@/lib/i18n/server';

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}

export default async function DashboardLayout({ children, params }: LayoutProps) {
  const { t } = await getServerT();
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const { workspaceSlug } = await params;

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.slug, workspaceSlug))
    .limit(1);

  if (!workspace) redirect('/workspaces');

  const [member] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspace.id),
        eq(workspaceMembers.userId, session.user.id),
      ),
    )
    .limit(1);

  if (!member) redirect('/workspaces');

  const projectList = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(eq(projects.workspaceId, workspace.id));

  return (
    <div className="flex h-screen bg-white">
      <Sidebar
        workspaceSlug={workspaceSlug}
        workspaceId={workspace.id}
        workspaceName={workspace.name}
        projects={projectList}
        userName={session.user.name ?? t('common.user')}
        userEmail={session.user.email ?? ''}
        role={member.role}
      />
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  );
}
