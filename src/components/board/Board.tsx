'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  rectIntersection,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Column, type ColumnData } from './Column';
import { TaskCard, type TaskData } from './TaskCard';

interface BoardProps {
  columns: ColumnData[];
  tasks: TaskData[];
  onTaskMove: (taskId: string, columnId: string, position: number) => void;
  onAddTask: (columnId: string) => void;
  onTaskClick: (task: TaskData) => void;
  onTimerToggle?: (taskId: string, action: 'pause' | 'resume') => void;
}

export function Board({ columns, tasks, onTaskMove, onAddTask, onTaskClick, onTimerToggle }: BoardProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const activeTask = useMemo(
    () => (activeId ? tasks.find((t) => t.id === activeId) ?? null : null),
    [activeId, tasks],
  );

  const sortedColumns = useMemo(
    () => [...columns].sort((a, b) => a.position - b.position),
    [columns],
  );

  const tasksByColumn = useMemo(() => {
    const map: Record<string, TaskData[]> = {};
    for (const col of columns) {
      map[col.id] = [];
    }
    for (const task of tasks) {
      if (map[task.columnId]) {
        map[task.columnId].push(task);
      }
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.position - b.position);
    }
    return map;
  }, [columns, tasks]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveId(null);

      const { active, over } = event;
      if (!over) return;

      const draggedId = active.id as string;
      const overId = over.id as string;

      const draggedTask = tasks.find((t) => t.id === draggedId);
      if (!draggedTask) return;

      // Determine target column
      let targetColumnId: string;
      const isColumn = columns.some((c) => c.id === overId);
      const overTask = tasks.find((t) => t.id === overId);

      if (isColumn) {
        targetColumnId = overId;
      } else if (overTask) {
        targetColumnId = overTask.columnId;
      } else {
        return;
      }

      // Calculate new position
      const targetTasks = (tasksByColumn[targetColumnId] ?? []).filter(
        (t) => t.id !== draggedId,
      );

      let newPosition: number;
      if (overTask && overTask.id !== draggedId) {
        const idx = targetTasks.findIndex((t) => t.id === overId);
        newPosition = idx >= 0 ? idx : targetTasks.length;
      } else {
        newPosition = targetTasks.length;
      }

      if (draggedTask.columnId !== targetColumnId || draggedTask.position !== newPosition) {
        onTaskMove(draggedId, targetColumnId, newPosition);
      }
    },
    [tasks, columns, tasksByColumn, onTaskMove],
  );

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
  }, []);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex h-full gap-4 overflow-x-auto pb-4">
        {sortedColumns.map((column) => (
          <Column
            key={column.id}
            column={column}
            tasks={tasksByColumn[column.id] ?? []}
            onAddTask={() => onAddTask(column.id)}
            onTaskClick={onTaskClick}
            onTimerToggle={onTimerToggle}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask && <TaskCard task={activeTask} isDragOverlay />}
      </DragOverlay>
    </DndContext>
  );
}
