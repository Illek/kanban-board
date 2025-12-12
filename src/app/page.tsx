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
import { usePermissions } from "@/hooks/usePermissions";
import { logoutUser } from "@/lib/authHelpers";
import { PermissionsDebug } from "@/components/PermissionsDebug";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  const { t, i18n } = useTranslation("page");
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

  // === Проверяем авторизацию ===
  useEffect(() => {
    const savedUser = localStorage.getItem("currentUser");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setCurrentUser(parsedUser);
      setIsAuthenticated(true);
      loadInitialData();
    } else {
      setIsLoading(false);
    }
  }, []);

  const handleAuthSuccess = () => {
    const savedUser = localStorage.getItem("currentUser");
    console.log("🔐 handleAuthSuccess called, savedUser:", savedUser);

    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        console.log("✅ Parsed user:", parsedUser);

        if (parsedUser && parsedUser.id) {
          setCurrentUser(parsedUser);
          setIsAuthenticated(true);

          // ⏱️ Небольшая задержка для загрузки прав
          setTimeout(() => {
            console.log("📊 Loading initial data after auth...");
            loadInitialData();
          }, 100);
        } else {
          console.error("❌ Parsed user has no id:", parsedUser);
        }
      } catch (error) {
        console.error("❌ Error parsing savedUser:", error);
      }
    } else {
      console.error("❌ No savedUser found in localStorage");
    }
  };

  // Также обновите handleLogout для очистки кэша прав:
  const handleLogout = () => {
    console.log("🚪 Logging out...");

    // Используем helper для очистки
    logoutUser(); // Это очистит и currentUser, и права

    setCurrentUser(null);
    setIsAuthenticated(false);
    setBoards([]);
    setSelectedBoard(null);
    setColumns([]);
    setTasks([]);
    setUsers([]);

    console.log("✅ Logout complete");
  };

  // === Инициализация ===
  const loadInitialData = async () => {
    try {
      const [usersRes, boardsRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/boards"),
      ]);

      const usersData = await usersRes.json();
      const boardsData = await boardsRes.json();

      if (usersData.success) setUsers(usersData.data);
      if (boardsData.success) {
        setBoards(boardsData.data);
        if (boardsData.data.length > 0) setSelectedBoard(boardsData.data[0]);
      }
    } catch (error) {
      console.error(t("load_data_error"), error);
    } finally {
      setIsLoading(false);
    }
  };

  // === При смене доски ===
  useEffect(() => {
    if (selectedBoard && isAuthenticated) {
      loadBoardData(selectedBoard.id);
    }
  }, [selectedBoard, isAuthenticated]);

  const loadBoardData = async (boardId: string) => {
    try {
      const [columnsRes, tasksRes] = await Promise.all([
        fetch(`/api/columns?boardId=${boardId}`),
        fetch(`/api/tasks?boardId=${boardId}`),
      ]);

      const columnsData = await columnsRes.json();
      const tasksData = await tasksRes.json();

      if (columnsData.success) setColumns(columnsData.data);
      if (tasksData.success) setTasks(tasksData.data);
    } catch (error) {
      console.error(t("load_board_error"), error);
    }
  };

  // === Обработчики ===
  const handleBoardSelect = (board: Board) => setSelectedBoard(board);
  const handleUserSelect = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("currentUser", JSON.stringify(user));
  };

  const handleBoardCreated = async (board: Board) => {
    setBoards(prev => [board, ...prev]);
    setSelectedBoard(board);
    await loadBoardData(board.id);
  };

  const handleBoardDeleted = (boardId: string) => {
    setBoards(prev => {
      const updated = prev.filter(b => b.id !== boardId);
      if (selectedBoard?.id === boardId) {
        const next = updated[0] ?? null;
        setSelectedBoard(next);
        next ? loadBoardData(next.id) : (setColumns([]), setTasks([]));
      }
      return updated;
    });
  };

  const handleTaskCreate = async (
    taskData: Partial<Task>,
    pendingFiles?: File[]
  ) => {
    if (!selectedBoard || !currentUser) return;
    try {
      // 1) Создаём задачу
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
        },
        body: JSON.stringify({
          ...taskData,
          boardId: selectedBoard.id,
          createdBy: currentUser.id,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        console.error(t("create_task_error"), data);
        return;
      }

      const createdTask = data.data;
      // Добавляем в локальный стейт задач
      setTasks(prev => [...prev, createdTask]);

      // 2) Если есть pendingFiles — загружаем их на /api/materials/upload с привязкой к taskId
      if (pendingFiles && pendingFiles.length > 0) {
        // загружаем файлы последовательно (можно параллельно, но последовательная загрузка проще для прогресс-логики)
        for (const file of pendingFiles) {
          try {
            const fd = new FormData();
            fd.append("file", file);
            fd.append("taskId", createdTask.id);
            // передаём userId — API использует заголовок или поле form
            fd.append("userId", currentUser.id);

            const upRes = await fetch("/api/materials/upload", {
              method: "POST",
              body: fd,
              // НЕ ставим Content-Type — fetch сам установит correct multipart/form-data с boundary
              headers: {
                // можно добавить заголовок авторизации или x-user-id если нужно:
                "x-user-id": currentUser.id,
              },
            });

            const upJson = await upRes.json();
            if (!upJson.success) {
              console.error(t("file_upload_error"), upJson);
            } else {
              // при желании — можно обновить состояние материалов, или добавить ссылку в задачу
              // но TaskMaterials/TaskView подтянет материалы по taskId при следующем рендере
              // опционально: если нужно сразу увидеть файлы в UI, можно добавить поле task.materials или bump version
              console.log(t("file_upload_success"), upJson.material);
            }
          } catch (err) {
            console.error(t("file_upload_error_detail"), err);
          }
        } // end for
      } // end if pendingFiles
    } catch (error) {
      console.error(t("create_task_error_detail"), error);
    }
  };

  const handleTaskDelete = (taskId: string) =>
    setTasks(prev => prev.filter(t => t.id !== taskId));

  const handleTaskMove = async (
    taskId: string,
    newColumnId: string,
    position: number
  ) => {
    // Получаем новую колонку, чтобы взять ее статус (если требуется)
    const newColumn = columns.find(c => c.id === newColumnId);
    if (!newColumn || !currentUser) return;

    // 1. Оптимистичное обновление UI
    const originalTasks = tasks; // Сохраняем состояние для возможного отката

    setTasks(prevTasks => {
      const taskToMove = prevTasks.find(t => t.id === taskId);
      if (!taskToMove) return prevTasks;

      // Удаляем задачу из старого списка
      const tasksWithoutMoved = prevTasks.filter(t => t.id !== taskId);

      // Создаем обновленную задачу
      const updatedTask = {
        ...taskToMove,
        columnId: newColumnId,
        status: newColumn.status, // Обновляем статус в соответствии с колонкой
        // NOTE: position мы обновляем ниже, но для оптимистичного UI
        // нам достаточно columnId и status.
      };

      // Вставляем задачу на новую позицию в колонке
      let newTasks = [];

      tasksWithoutMoved.forEach(t => {
        if (t.columnId === newColumnId) {
          // Внутри новой колонки: вставляем на нужную позицию
          if (
            newTasks.filter(n => n.columnId === newColumnId).length === position
          ) {
            newTasks.push(updatedTask as Task);
          }
          newTasks.push(t);
        } else {
          newTasks.push(t);
        }
      });

      // Если вставка произошла в конец пустой колонки или в конец списка
      if (newTasks.length === tasksWithoutMoved.length) {
        if (newColumnId === taskToMove.columnId) {
          // Если в той же колонке
          newTasks = [...tasksWithoutMoved];
          newTasks.splice(position, 0, updatedTask as Task);
        } else {
          // Если в новой колонке
          newTasks = [...tasksWithoutMoved];
          newTasks.splice(
            newTasks.findIndex(t => t.columnId !== newColumnId),
            0,
            updatedTask as Task
          );
          // Эта логика может быть сложной, если у вас много колонок
          // Простейший вариант: добавляем в конец
          // newTasks.push(updatedTask as Task);
        }
      }

      // ПРОЩЕ: Сортировка по columnId и position, затем вставка
      const sortedTasks = [...tasksWithoutMoved];
      sortedTasks.splice(position, 0, updatedTask as Task);

      // NOTE: Реальная сортировка должна происходить после API-ответа,
      // но для немедленного фидбека достаточно этого.
      // Давайте используем простую логику, которая вставляет элемент
      // и пересортировывает весь массив:
      const tempTasks = [...prevTasks.filter(t => t.id !== taskId)];
      const taskWithNewCol = {
        ...taskToMove,
        columnId: newColumnId,
        status: newColumn.status,
      };

      // Собираем новый список:
      // 1. Все задачи, которые не в новой колонке
      const otherTasks = tempTasks.filter(t => t.columnId !== newColumnId);
      // 2. Все задачи в новой колонке
      const targetColumnTasks = tempTasks.filter(
        t => t.columnId === newColumnId
      );

      // 3. Вставляем перемещенную задачу
      targetColumnTasks.splice(position, 0, taskWithNewCol as Task);

      // Соединяем обратно
      return [...otherTasks, ...targetColumnTasks].map((t, idx) => ({
        ...t,
        position: idx, // Временно обновляем позицию, если она важна для порядка
      }));
    });

    // 2. Вызов API для обновления на сервере
    try {
      const response = await fetch(`/api/tasks`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
        },
        // Мы отправляем только задачи, которые фактически изменили колонку/позицию
        body: JSON.stringify({
          updates: [
            {
              id: taskId,
              columnId: newColumnId,
              position: position,
              status: newColumn.status,
            },
          ],
          editorId: currentUser.id,
        }),
      });

      // 🔧 Этот вариант обработки ошибки безопасен: не рухнет, даже если сервер вернёт пустой ответ, 405, 500 или HTML-страницу.
      if (!response.ok) {
        let errorData = {};
        try {
          const text = await response.text();
          errorData = text ? JSON.parse(text) : {};
        } catch {
          errorData = {};
        }

        console.error(
          t("api_move_error"),
          (errorData as any).message || response.statusText
        );

        setTasks(originalTasks);
        alert(
          `${t("move_task_error")}: ${
            (errorData as any).message || t("server_error")
          }`
        );
        return;
      }

      // Если сервер успешно обработал и, возможно, вернул обновленный список
      // (хотя ваш API-маршрут /batch, похоже, возвращает только обновленные задачи)
      // В идеале, после успешного ответа, нужно пересортировать весь список
      // задач из API, чтобы синхронизировать position.
      // Пока оставим оптимистичный вариант, но при сбоях нужна полная перезагрузка.
    } catch (error) {
      console.error(t("network_move_error"), error);
      setTasks(originalTasks); // Откат при сетевой ошибке
      alert(t("network_move_alert"));
    }
  };

  // === НОВЫЕ обработчики для колонок ===
  const handleColumnCreated = (newColumn: Column) => {
    console.log("handleColumnCreated called:", newColumn); // Отладка
    setColumns(prev =>
      [...prev, newColumn].sort((a, b) => a.position - b.position)
    );
  };

  const handleColumnEdit = (updatedColumn: Column) => {
    console.log("handleColumnEdit called:", updatedColumn); // Отладка
    setColumns(prev =>
      prev.map(col => (col.id === updatedColumn.id ? updatedColumn : col))
    );
  };

  const handleColumnDeleted = (columnId: string) => {
    console.log("✅ handleColumnDeleted called with:", columnId); // Отладка
    console.log("Current columns before delete:", columns); // Отладка

    // Удаляем колонку из состояния
    setColumns(prev => {
      const updated = prev.filter(col => col.id !== columnId);
      console.log("Updated columns after delete:", updated); // Отладка
      return updated;
    });

    // Удаляем все задачи из этой колонки
    setTasks(prev => {
      const updated = prev.filter(task => task.columnId !== columnId);
      console.log("Updated tasks after column delete:", updated); // Отладка
      return updated;
    });

    console.log("✅ handleColumnDeleted completed"); // Отладка
  };

  const handleColumnColorChange = (columnId: string, color: string) => {
    console.log("handleColumnColorChange called:", { columnId, color });
    // Обновить состояние колонок с новым цветом
    setColumns(prev =>
      prev.map(col => (col.id === columnId ? { ...col, color } : col))
    );
  };

  // === Проверка ролей и прав ===
  const isAdmin =
    currentUser?.role === "ADMIN" || currentUser?.role === "OWNER";

  // Получаем эффективные права с бекенда для текущего пользователя
  const {
    loading: permissionsLoading,
    error: permissionsError,
    canManageUsers,
    canManageRoles,
    canAny,
    canAll,
  } = usePermissions(currentUser?.id ?? null);

  // === Отображение ===
  if (!isAuthenticated)
    return (
      <>
        <AuthForm onSuccess={handleAuthSuccess} />
        <LanguageSwitcher />
      </>
    );
  if (isLoading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">{t("loading")}</p>
        </div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-700 transition-colors duration-[230ms]">
      {/* ======= Хедер ======= */}
      <header
        className="bg-white shadow-sm border-b border-gray-200
      dark:bg-gray-800 dark:border-gray-900 transition-colors duration-[230ms] dark:dark-shadow"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors duration-[230ms]">
                {t("app_title")}
              </h1>

              {/* Обновленная навигация с новыми стилями */}
              <ThemeToggle />
              <nav className="flex bg-[#F5F8FD] rounded-xl p-2 border border-gray-200 global-modal-common-input dark:border-gray-900 dark:bg-gray-700">
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setActiveTab("kanban")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      activeTab === "kanban"
                        ? " tabs-btn-active dark:dark-btn-active"
                        : " text-gray-600 tabs-btn dark:dark-btn "
                    }`}
                  >
                    <span>{t("kanban_tab")}</span>
                  </button>
                  <button
                    onClick={() => setActiveTab("materials")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      activeTab === "materials"
                        ? "dark:dark-btn-active tabs-btn-active"
                        : " text-gray-600 tabs-btn dark:dark-btn"
                    }`}
                  >
                    <span>{t("materials_tab")}</span>
                  </button>

                  <PermissionsDebug />

                  {/* Показ кнопки "Роли и права" — если админ или имеет право role.manage */}
                  {(isAdmin || !!canManageRoles) && (
                    <button
                      onClick={() => setActiveTab("roles")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        activeTab === "roles"
                          ? "dark:dark-btn-active tabs-btn-active"
                          : " text-gray-600 tabs-btn dark:dark-btn"
                      }`}
                    >
                      <span>{t("roles_and_permissions_tab")}</span>
                    </button>
                  )}

                  {/* Показ кнопки "Пользователи" — если админ или имеет право user.manage */}
                  {(isAdmin || !!canManageUsers) && (
                    <button
                      onClick={() => setActiveTab("users")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        activeTab === "users"
                          ? "dark:dark-btn-active tabs-btn-active"
                          : " text-gray-600 tabs-btn dark:dark-btn"
                      }`}
                    >
                      <span>{t("users_tab")}</span>
                    </button>
                  )}
                </div>
              </nav>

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
                className="tabs-btn px-4 py-2 text-sm text-gray-900 hover:text-gray-50 hover:border-red-300 hover:bg-red-500 rounded-lg transition-colors dark:text-gray-100 dark:bg-gray-600 dark:hover:bg-red-600 dark:hover:border-red-800"
              >
                {t("logout")}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ======= Контент ======= */}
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
              onColumnDeleted={handleColumnDeleted}
              onColumnEdit={handleColumnEdit}
              onColumnColorChange={handleColumnColorChange}
              onBoardDeleted={handleBoardDeleted}
            />
          ) : (
            <div className="text-center py-12">
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t("no_boards_title")}
              </h3>
              <p className="text-gray-500">{t("no_boards_text")}</p>
            </div>
          )
        ) : activeTab === "materials" ? (
          <MaterialLibrary currentUser={currentUser} />
        ) : activeTab === "roles" ? (
          // 🛑 СТАРОЕ: isAdmin && currentUser ? (
          // ✅ НОВОЕ: Доступ, если Admin ИЛИ есть право canManageRoles
          (isAdmin || canManageRoles) && currentUser ? (
            <AdminRolePanel
              currentUser={{
                id: currentUser.id,
                email: currentUser.email,
                name: currentUser.name,
                role: currentUser.role,
              }}
            />
          ) : (
            <p>{t("not_enough_permissions")}</p>
          )
        ) : activeTab === "users" &&
          (isAdmin || canManageUsers) &&
          currentUser ? (
          <AdminUsersPanel
            currentUser={{
              id: currentUser.id,
              email: currentUser.email,
              name: currentUser.name,
              role: currentUser.role,
            }}
          />
        ) : (
          <p>{t("not_enough_permissions")}</p>
        )}
      </main>
      <LanguageSwitcher />
    </div>
  );
}
