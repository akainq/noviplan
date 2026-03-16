'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Trash2, GripVertical, Clock, Play, CheckCircle2, Pencil } from 'lucide-react';
import { useColumns } from '@/hooks/useColumns';
import { TagBadge } from '@/components/common/TagBadge';
import { cn } from '@/lib/utils';
type ColumnType = 'todo' | 'in_progress' | 'done';

interface TagData {
  id: string;
  name: string;
  color: string | null;
}

const TAG_COLORS = [
  { value: '#3B82F6', label: 'Blue' },
  { value: '#10B981', label: 'Green' },
  { value: '#F59E0B', label: 'Yellow' },
  { value: '#EF4444', label: 'Red' },
  { value: '#8B5CF6', label: 'Purple' },
  { value: '#EC4899', label: 'Pink' },
  { value: '#6B7280', label: 'Gray' },
  { value: '#F97316', label: 'Orange' },
  { value: '#14B8A6', label: 'Teal' },
];

const columnTypes: { value: ColumnType; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
  { value: 'todo', label: 'К выполнению', icon: Clock, desc: 'Таймер не активен' },
  { value: 'in_progress', label: 'В работе', icon: Play, desc: 'Таймер запускается' },
  { value: 'done', label: 'Готово', icon: CheckCircle2, desc: 'Таймер останавливается' },
];

export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ workspaceSlug: string; projectId: string }>();
  const { columns, createColumn, updateColumns, deleteColumn } = useColumns(projectId);

  const [newColName, setNewColName] = useState('');
  const [newColColor, setNewColColor] = useState('#3B82F6');
  const [newColType, setNewColType] = useState<ColumnType>('in_progress');

  // Tags state
  const [projectTags, setProjectTags] = useState<TagData[]>([]);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#3B82F6');
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editTagName, setEditTagName] = useState('');
  const [editTagColor, setEditTagColor] = useState('');

  const fetchTags = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/tags`);
      if (res.ok) setProjectTags(await res.json());
    } catch {}
  }, [projectId]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}/tags`);
        if (!cancelled && res.ok) setProjectTags(await res.json());
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  async function handleCreateTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTagName.trim(), color: newTagColor }),
      });
      if (res.ok) {
        setNewTagName('');
        setNewTagColor('#3B82F6');
        fetchTags();
      }
    } catch {}
  }

  async function handleUpdateTag(tagId: string) {
    if (!editTagName.trim()) return;
    try {
      await fetch(`/api/projects/${projectId}/tags`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: tagId, name: editTagName.trim(), color: editTagColor || null }),
      });
      setEditingTagId(null);
      fetchTags();
    } catch {}
  }

  async function handleDeleteTag(tagId: string) {
    if (!confirm('Удалить тег? Он будет снят со всех задач.')) return;
    try {
      await fetch(`/api/projects/${projectId}/tags?tagId=${tagId}`, { method: 'DELETE' });
      fetchTags();
    } catch {}
  }

  // DnD state
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const sorted = [...columns].sort((a, b) => a.position - b.position);

  async function handleAddColumn(e: React.FormEvent) {
    e.preventDefault();
    if (!newColName.trim()) return;
    await createColumn({ name: newColName.trim(), color: newColColor, columnType: newColType });
    setNewColName('');
    setNewColColor('#3B82F6');
    setNewColType('in_progress');
  }

  async function handleRename(colId: string, newName: string) {
    const updated = columns.map((c) =>
      c.id === colId ? { ...c, name: newName } : c,
    );
    await updateColumns(updated);
  }

  async function handleTypeChange(colId: string, newType: ColumnType) {
    const updated = columns.map((c) =>
      c.id === colId ? { ...c, columnType: newType } : c,
    );
    await updateColumns(updated);
  }

  async function handleDelete(colId: string) {
    const others = columns.filter((c) => c.id !== colId);
    if (others.length === 0) {
      alert('Нельзя удалить последнюю колонку');
      return;
    }
    if (confirm('Удалить колонку? Задачи будут перемещены в первую оставшуюся.')) {
      await deleteColumn(colId, others[0].id);
    }
  }

  // Reorder after drop
  const handleDragEnd = useCallback(() => {
    if (dragIdx === null || overIdx === null || dragIdx === overIdx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }

    const reordered = [...sorted];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(overIdx, 0, moved);

    const withPositions = reordered.map((col, i) => ({ ...col, position: i }));
    updateColumns(withPositions);

    setDragIdx(null);
    setOverIdx(null);
  }, [dragIdx, overIdx, sorted, updateColumns]);

  // Compute display order with preview
  const displayOrder = (() => {
    if (dragIdx === null || overIdx === null || dragIdx === overIdx) return sorted;
    const reordered = [...sorted];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(overIdx, 0, moved);
    return reordered;
  })();

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold text-[var(--foreground)]">Настройки проекта</h2>

      <section className="mt-8">
        <h3 className="text-sm font-medium text-[var(--foreground)]">Колонки доски</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Перетащите для изменения порядка. Тип колонки определяет поведение таймера.
        </p>

        <div ref={listRef} className="mt-4 space-y-1">
          {displayOrder.map((col, idx) => {
            const originalIdx = sorted.findIndex((c) => c.id === col.id);
            const isDragged = dragIdx !== null && sorted[dragIdx]?.id === col.id;

            return (
              <div
                key={col.id}
                draggable
                onDragStart={(e) => {
                  setDragIdx(originalIdx);
                  e.dataTransfer.effectAllowed = 'move';
                  // Transparent drag image
                  const el = e.currentTarget;
                  e.dataTransfer.setDragImage(el, el.offsetWidth / 2, 20);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setOverIdx(idx);
                }}
                onDragEnd={handleDragEnd}
                className={cn(
                  'flex items-center gap-3 rounded-lg border bg-white px-3 py-2.5 transition-all',
                  isDragged
                    ? 'border-[var(--accent)] bg-blue-50 shadow-md'
                    : 'border-[var(--border)]',
                  overIdx === idx && dragIdx !== null && !isDragged && 'border-t-2 border-t-[var(--accent)]',
                )}
              >
                <GripVertical className="h-4 w-4 cursor-grab text-[var(--muted)] active:cursor-grabbing" />
                <div
                  className="h-4 w-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: col.color ?? '#6B7280' }}
                />
                <input
                  defaultValue={col.name}
                  key={col.id + col.name}
                  onBlur={(e) => {
                    if (e.target.value !== col.name) {
                      handleRename(col.id, e.target.value);
                    }
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                />
                <select
                  value={(col as { columnType?: string }).columnType ?? 'todo'}
                  onChange={(e) => handleTypeChange(col.id, e.target.value as ColumnType)}
                  className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-xs text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {columnTypes.map((ct) => (
                    <option key={ct.value} value={ct.value}>{ct.label}</option>
                  ))}
                </select>
                <button
                  onClick={() => handleDelete(col.id)}
                  className="rounded-md p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[#C4554D]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddColumn} className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">Новая колонка</p>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newColColor}
              onChange={(e) => setNewColColor(e.target.value)}
              className="h-8 w-8 cursor-pointer rounded border border-[var(--border)] bg-white"
            />
            <input
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="Название..."
              className="min-w-0 flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <select
              value={newColType}
              onChange={(e) => setNewColType(e.target.value as ColumnType)}
              className="rounded-md border border-[var(--border)] bg-white px-2 py-1.5 text-xs text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
            >
              {columnTypes.map((ct) => (
                <option key={ct.value} value={ct.value}>{ct.label}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newColName.trim()}
              className="flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Добавить
            </button>
          </div>
        </form>
      </section>

      {/* Tags section */}
      <section className="mt-10">
        <h3 className="text-sm font-medium text-[var(--foreground)]">Теги</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Создавайте теги для классификации задач проекта.
        </p>

        <div className="mt-4 space-y-1">
          {projectTags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center gap-3 rounded-lg border border-[var(--border)] bg-white px-3 py-2.5"
            >
              {editingTagId === tag.id ? (
                <>
                  <select
                    value={editTagColor}
                    onChange={(e) => setEditTagColor(e.target.value)}
                    className="h-8 rounded border border-[var(--border)] bg-white px-1 text-xs focus:border-[var(--accent)] focus:outline-none"
                  >
                    {TAG_COLORS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    value={editTagName}
                    onChange={(e) => setEditTagName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleUpdateTag(tag.id); } }}
                    className="min-w-0 flex-1 bg-transparent text-sm text-[var(--foreground)] focus:outline-none"
                    autoFocus
                  />
                  <button
                    onClick={() => handleUpdateTag(tag.id)}
                    className="rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                  >
                    Сохранить
                  </button>
                  <button
                    onClick={() => setEditingTagId(null)}
                    className="rounded-md px-2 py-1 text-xs text-[var(--muted)] hover:bg-[var(--hover-bg)]"
                  >
                    Отмена
                  </button>
                </>
              ) : (
                <>
                  <TagBadge name={tag.name} color={tag.color} />
                  <div className="flex-1" />
                  <button
                    onClick={() => {
                      setEditingTagId(tag.id);
                      setEditTagName(tag.name);
                      setEditTagColor(tag.color ?? '#6B7280');
                    }}
                    className="rounded-md p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--foreground)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteTag(tag.id)}
                    className="rounded-md p-1 text-[var(--muted)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[#C4554D]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          ))}

          {projectTags.length === 0 && (
            <div className="rounded-lg border border-dashed border-[var(--border)] py-6 text-center text-xs text-[var(--muted)]">
              Нет тегов
            </div>
          )}
        </div>

        <form onSubmit={handleCreateTag} className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--sidebar-bg)] p-3">
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">Новый тег</p>
          <div className="flex items-center gap-2">
            <select
              value={newTagColor}
              onChange={(e) => setNewTagColor(e.target.value)}
              className="h-8 rounded border border-[var(--border)] bg-white px-1 text-xs focus:border-[var(--accent)] focus:outline-none"
            >
              {TAG_COLORS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <div
              className="h-4 w-4 rounded-full flex-shrink-0"
              style={{ backgroundColor: newTagColor }}
            />
            <input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Название тега..."
              className="min-w-0 flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newTagName.trim()}
              className="flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Добавить
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
