import { db } from '@/db';
import { eq, asc } from 'drizzle-orm';
import { projectArtifacts, users } from '@/db/schema';

export interface ProjectArtifactContext {
  id: string;
  title: string;
  content: string;
  artifactType: string | null;
  sourceType: string | null;
  author?: { name: string } | null;
}

export async function getProjectArtifacts(projectId: string): Promise<ProjectArtifactContext[]> {
  const result = await db
    .select({
      id: projectArtifacts.id,
      title: projectArtifacts.title,
      content: projectArtifacts.content,
      artifactType: projectArtifacts.artifactType,
      sourceType: projectArtifacts.sourceType,
      authorName: users.name,
    })
    .from(projectArtifacts)
    .leftJoin(users, eq(projectArtifacts.authorId, users.id))
    .where(eq(projectArtifacts.projectId, projectId))
    .orderBy(asc(projectArtifacts.createdAt));

  return result.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    artifactType: r.artifactType,
    sourceType: r.sourceType,
    author: r.authorName ? { name: r.authorName } : null,
  }));
}

/**
 * Formats project artifacts into a text block suitable for injection into
 * agent system prompts. Returns empty string if no artifacts exist.
 */
export async function getProjectArtifactsContext(projectId: string): Promise<string> {
  const artifacts = await getProjectArtifacts(projectId);
  if (artifacts.length === 0) return '';

  const sections: string[] = [
    '## Project Artifacts (Knowledge Base)',
    '',
    `The project has ${artifacts.length} artifact(s) that provide context:`,
    '',
  ];

  for (const artifact of artifacts) {
    sections.push(`### ${artifact.title}`);
    sections.push(`Type: ${artifact.artifactType ?? 'other'} | Source: ${artifact.sourceType ?? 'manual'}`);
    sections.push('');
    sections.push(artifact.content);
    sections.push('');
    sections.push('---');
    sections.push('');
  }

  return sections.join('\n');
}
