"use client";

import { useState } from "react";
import { Board, Column, Task, User, TaskPriority } from "@/types";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCreateModal } from "./TaskCreateModal";

interface KanbanBoardProps {
  board: Board;
  columns: Column[];
  tasks: Task[];
  users: User[];
  currentUser: User | null;
  onTaskCreate: (taskData: Partial<Task>) => void;
  onTaskMove: (taskId: string, columnId: string, position: number) => void;
  onTaskDelete?: (taskId: string) => void;
  onColumnCreate: () => void;
  onColumnEdit: (column: Column) => void;
  onColumnDelete: (columnId: string) => void;
}

export function KanbanBoard({
  board,
  columns,
  tasks,
  users,
  currentUser,
  onTaskCreate,
  onTaskMove,
  onTaskDelete,
  onColumnCreate,
  onColumnEdit,
  onColumnDelete,
}: KanbanBoardProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedColumn, setSelectedColumn] = useState<Column | null>(null);

  const handleCreateTask = (columnId: string) => {
    const column = columns.find(c => c.id === columnId);
    if (column) {
      setSelectedColumn(column);
      setIsCreateModalOpen(true);
    }
  };

  const handleTaskSubmit = (taskData: Partial<Task>) => {
    if (selectedColumn) {
      onTaskCreate({
        ...taskData,
        columnId: selectedColumn.id,
        priority: taskData.priority || TaskPriority.MEDIUM,
      });
      setIsCreateModalOpen(false);
      setSelectedColumn(null);
    }
  };

  const getTasksForColumn = (columnId: string) => {
    return tasks
      .filter(task => task.columnId === columnId)
      .sort((a, b) => a.position - b.position);
  };

  return (
    <div className="h-full">
      {/* Заголовок доски */}
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-900">{board.name}</h2>
        {board.description && (
          <p className="text-gray-600 mt-2">{board.description}</p>
        )}
      </div>

      {/* Канбан колонки */}
      <div className="flex space-x-6 overflow-x-auto pb-6">
        {columns.map(column => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={getTasksForColumn(column.id)}
            users={users}
            currentUser={currentUser}
            onCreateTask={() => handleCreateTask(column.id)}
            onTaskMove={onTaskMove}
            onTaskDelete={onTaskDelete}
          />
        ))}
      </div>

      {/* Модальное окно создания задачи */}
      {isCreateModalOpen && selectedColumn && (
        <TaskCreateModal
          column={selectedColumn}
          users={users}
          onSubmit={handleTaskSubmit}
          onClose={() => {
            setIsCreateModalOpen(false);
            setSelectedColumn(null);
          }}
        />
      )}
    </div>
  );
}
