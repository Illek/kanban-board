// src/components/BoardSelector.tsx
"use client";

import { useState } from "react";
import { Board, User } from "@/types";
import {
  ChevronDownIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { usePermissions } from "@/hooks/usePermissions";
import { useTranslation } from "react-i18next";

interface BoardSelectorProps {
  boards: Board[];
  selectedBoard: Board | null;
  onBoardSelect: (board: Board) => void;
  onBoardCreated?: (board: Board) => void;
  onBoardDeleted: (boardId: string) => void;
  currentUser: User | null;
}

export function BoardSelector({
  boards,
  selectedBoard,
  onBoardSelect,
  onBoardCreated,
  onBoardDeleted,
  currentUser,
}: BoardSelectorProps) {
  const { t } = useTranslation("boardSelector");
  const [isOpen, setIsOpen] = useState(false);

  // Проверяем права для текущего пользованика
  const { canCreateBoards, canDeleteBoards } = usePermissions(
    currentUser?.id,
    selectedBoard?.id
  );

  const handleBoardSelect = (board: Board) => {
    onBoardSelect(board);
    setIsOpen(false);
  };

  const handleCreateBoard = async () => {
    if (!canCreateBoards) {
      alert(t("no_create_permission"));
      return;
    }

    const name = prompt(t("create_board_prompt"));
    if (!name?.trim()) return;

    if (!currentUser) {
      alert(t("select_user_first"));
      return;
    }

    try {
      const res = await fetch(`/api/boards`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
        },
        body: JSON.stringify({
          name: name.trim(),
          ownerId: currentUser.id,
          createdBy: currentUser.id,
        }),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        console.log("Доска создана:", json.data);
        if (onBoardCreated) onBoardCreated(json.data);
        setIsOpen(false);
        alert(t("board_created_success"));
      } else {
        alert(json.error || json.message || t("create_board_error"));
      }
    } catch (error) {
      console.error("Ошибка при создании доски:", error);
      alert(t("create_board_error"));
    }
  };

  const handleDeleteBoard = async (board: Board) => {
    if (!canDeleteBoards) {
      alert(t("no_delete_permission"));
      return;
    }

    if (!confirm(t("delete_board_confirm", { boardName: board.name }))) return;
    if (!currentUser) return;

    try {
      const res = await fetch(`/api/boards/${board.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
        },
        body: JSON.stringify({ userId: currentUser.id }),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        onBoardDeleted(board.id);
        setIsOpen(false);
        alert(t("board_deleted_success"));
      } else {
        console.error("Delete board error:", json);
        alert(json.error || json.message || t("delete_board_error"));
      }
    } catch (error) {
      console.error("Ошибка при удалении доски:", error);
      alert(t("delete_board_error"));
    }
  };

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center space-x-2">
        <div
          onClick={() => setIsOpen(s => !s)}
          className="min-w-[128px] cursor-pointer px-3 py-2 border rounded-lg flex items-center justify-between space-x-2 bg-white hover:bg-gray-50 transition-colors"
        >
          <span>{selectedBoard ? selectedBoard.name : t("select_board")}</span>
          <ChevronDownIcon
            className={`w-4 h-4 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {isOpen && (
        <>
          {/* Overlay для закрытия при клике вне */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown меню */}
          <div className="absolute mt-2 w-64 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
            <div className="py-2 px-2">
              {/* Кнопка создания доски — показывается только если есть право */}
              {canCreateBoards && (
                <button
                  onClick={handleCreateBoard}
                  className="btn-success w-full mb-1 flex items-center space-x-2 justify-center"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>{t("create_board_button")}</span>
                </button>
              )}

              {/* Список досок */}
              {boards.map(b => (
                <div
                  key={b.id}
                  className="flex rounded-md items-center justify-between px-2 py-2 hover:bg-gray-100 transition-colors"
                >
                  <button
                    onClick={() => handleBoardSelect(b)}
                    className={`text-left text-sm flex-grow ${
                      selectedBoard?.id === b.id
                        ? "text-blue-600 font-medium"
                        : ""
                    }`}
                  >
                    {b.name}
                  </button>

                  {/* Кнопка удаления доски — только если есть право */}
                  {canDeleteBoards && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        handleDeleteBoard(b);
                      }}
                      className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                      title={t("delete_board_title")}
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
