import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ workspaceSlug: string; projectId: string }>;
}

export default async function ProjectPage({ params }: PageProps) {
  const { workspaceSlug, projectId } = await params;
  redirect(`/${workspaceSlug}/${projectId}/board`);
}
