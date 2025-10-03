"use client";

import { useState, useEffect } from "react";
import { Board, Column, Task, User } from "@/types";
import { KanbanBoard } from "@/components/KanbanBoard";
import { BoardSelector } from "@/components/BoardSelector";
import { UserSelector } from "@/components/UserSelector";
import { MaterialLibrary } from "@/components/MaterialLibrary";
import { AdminRolePanel } from "@/components/AdminRolePanel";
import { AdminUsersPanel } from "@/components/AdminUsersPanel";
import { AuthForm } from "@/components/AuthForm";

export default function Home() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "kanban" | "materials" | "roles" | "users"
  >("kanban");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Проверяем аутентификацию при загрузке
  useEffect(() => {
    const savedUser = localStorage.getItem("currentUser");
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
      loadInitialData();
    } else {
      setIsLoading(false);
    }
  }, []);

  const handleAuthSuccess = () => {
    const savedUser = localStorage.getItem("currentUser");
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
      loadInitialData();
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    // оптимистично: удаляем локально (или после подтверждения от API)
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    setCurrentUser(null);
    setIsAuthenticated(false);
    setBoards([]);
    setSelectedBoard(null);
    setColumns([]);
    setTasks([]);
    setUsers([]);
  };

  // Загрузка данных при инициализации
  const loadInitialData = async () => {
    try {
      // Загружаем пользователей
      const usersResponse = await fetch("/api/users");
      const usersData = await usersResponse.json();
      if (usersData.success) {
        setUsers(usersData.data);
      }

      // Загружаем доски
      const boardsResponse = await fetch("/api/boards");
      const boardsData = await boardsResponse.json();
      if (boardsData.success) {
        setBoards(boardsData.data);
        // Выбираем первую доску по умолчанию
        if (boardsData.data.length > 0) {
          setSelectedBoard(boardsData.data[0]);
        }
      }
    } catch (error) {
      console.error("Ошибка при загрузке данных:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Загрузка колонок и задач при смене доски
  useEffect(() => {
    if (selectedBoard && isAuthenticated) {
      loadBoardData(selectedBoard.id);
    }
  }, [selectedBoard, isAuthenticated]);

  const loadBoardData = async (boardId: string) => {
    try {
      // Загружаем колонки
      const columnsResponse = await fetch(`/api/columns?boardId=${boardId}`);
      const columnsData = await columnsResponse.json();
      if (columnsData.success) {
        setColumns(columnsData.data);
      }

      // Загружаем задачи
      const tasksResponse = await fetch(`/api/tasks?boardId=${boardId}`);
      const tasksData = await tasksResponse.json();
      if (tasksData.success) {
        setTasks(tasksData.data);
      }
    } catch (error) {
      console.error("Ошибка при загрузке данных доски:", error);
    }
  };

  const handleBoardCreated = async (board: Board) => {
    // Вставляем новую доску локально и делаем её выбранной
    setBoards(prev => [board, ...prev]);
    setSelectedBoard(board);
    // Подгружаем колонки/задачи для новой доски (обычно пустые, но безопасно)
    await loadBoardData(board.id);
  };

  const handleBoardDeleted = (boardId: string) => {
    setBoards(prevBoards => {
      const newBoards = prevBoards.filter(b => b.id !== boardId);
      // Если текущая выбранная доска была удалена — переключаем
      if (selectedBoard?.id === boardId) {
        const next = newBoards[0] ?? null;
        setSelectedBoard(next);
        if (next) {
          loadBoardData(next.id);
        } else {
          setColumns([]);
          setTasks([]);
        }
      }
      return newBoards;
    });
  };

  const handleColumnCreated = (column: Column) => {
    // Просто перезагрузим колонки и задачи для текущей доски
    if (selectedBoard) {
      loadBoardData(selectedBoard.id);
    }
  };

  const handleColumnDeleted = (columnId: string) => {
    if (selectedBoard) {
      loadBoardData(selectedBoard.id);
    }
  };

  const handleBoardSelect = (board: Board) => {
    setSelectedBoard(board);
  };

  const handleUserSelect = (user: User) => {
    setCurrentUser(user);
    // Сохраняем выбранного пользователя в localStorage
    localStorage.setItem("currentUser", JSON.stringify(user));
  };

  const handleTaskCreate = async (taskData: Partial<Task>) => {
    if (!selectedBoard || !currentUser) return;

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...taskData,
          boardId: selectedBoard.id,
          createdBy: currentUser.id,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setTasks(prev => [...prev, data.data]);
      }
    } catch (error) {
      console.error("Ошибка при создании задачи:", error);
    }
  };

  const handleColumnEdit = (updatedColumn: Column) => {
    setColumns(prevColumns =>
      prevColumns.map(column =>
        // Находим старую колонку по ID и заменяем ее новой
        column.id === updatedColumn.id ? updatedColumn : column
      )
    );
  };

  const handleTaskMove = async (
    taskId: string,
    newColumnId: string,
    newPosition: number
  ) => {
    try {
      const response = await fetch("/api/tasks", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          updates: [
            { id: taskId, columnId: newColumnId, position: newPosition },
          ],
        }),
      });

      const data = await response.json();
      if (data.success) {
        // Обновляем локальное состояние
        setTasks(prev =>
          prev.map(task => {
            if (task.id === taskId) {
              return { ...task, columnId: newColumnId, position: newPosition };
            }
            return task;
          })
        );
      }
    } catch (error) {
      console.error("Ошибка при перемещении задачи:", error);
    }
  };

  if (!isAuthenticated) {
    return <AuthForm onSuccess={handleAuthSuccess} />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Заголовок с кнопкой выхода */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">Мини-СРМ</h1>

              {/* Табы навигации */}
              <nav className="flex space-x-4">
                <button
                  onClick={() => setActiveTab("kanban")}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "kanban"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  Канбан-доска
                </button>
                <button
                  onClick={() => setActiveTab("materials")}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "materials"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  Материалы
                </button>
                <button
                  onClick={() => setActiveTab("roles")}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "roles"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  Админ-панель
                </button>
                <button
                  onClick={() => setActiveTab("users")}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === "users"
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  Пользователи
                </button>
              </nav>

              {/* Селектор доски только для канбана */}
              {activeTab === "kanban" && selectedBoard && (
                <BoardSelector
                  boards={boards}
                  selectedBoard={selectedBoard}
                  onBoardSelect={handleBoardSelect}
                  onBoardCreated={handleBoardCreated}
                  onBoardDeleted={handleBoardDeleted}
                  currentUser={currentUser}
                />
              )}
            </div>

            <div className="flex items-center space-x-4">
              {currentUser && (
                <UserSelector
                  users={users}
                  currentUser={currentUser}
                  onUserSelect={handleUserSelect}
                />
              )}
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Основной контент */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "kanban" ? (
          selectedBoard ? (
            <KanbanBoard
              board={selectedBoard}
              columns={columns}
              tasks={tasks}
              users={users}
              currentUser={currentUser}
              onTaskCreate={handleTaskCreate}
              onTaskMove={handleTaskMove}
              onTaskDelete={handleTaskDelete}
              onColumnCreated={handleColumnCreated}
              onColumnEdit={handleColumnEdit}
              onColumnDeleted={handleColumnDeleted}
            />
          ) : (
            <div className="text-center py-12">
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Нет доступных досок
              </h3>
              <p className="text-gray-500">
                Создайте новую доску для начала работы
              </p>
            </div>
          )
        ) : activeTab === "materials" ? (
          <MaterialLibrary currentUser={currentUser} />
        ) : activeTab === "roles" ? (
          <AdminRolePanel />
        ) : (
          <AdminUsersPanel />
        )}
      </main>
    </div>
  );
}
