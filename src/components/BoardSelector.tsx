// src/components/BoardSelector.tsx
"use client";

import { useState } from "react";
import { Board, User } from "@/types";
import { ChevronDownIcon, PlusIcon } from "@heroicons/react/24/outline";
import { usePermissions } from "@/hooks/usePermissions";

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
  const [isOpen, setIsOpen] = useState(false);
  const { canCreate } = usePermissions(currentUser?.id, selectedBoard?.id);

  const handleBoardSelect = (board: Board) => {
    onBoardSelect(board);
    setIsOpen(false);
  };

  const handleCreateBoard = async () => {
    const name = prompt("Название новой доски:");
    if (!name?.trim()) return;

    if (!currentUser) {
      alert("Сначала выберите текущего пользователя (owner).");
      return;
    }

    try {
      const res = await fetch(`/api/boards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          ownerId: currentUser.id,
          createdBy: currentUser.id,
        }),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        console.log("Доска создана:", json.data);
        if (onBoardCreated) {
          onBoardCreated(json.data);
        }
        setIsOpen(false);
        alert("Доска успешно создана!");
      } else {
        alert(json.message || "Ошибка создания доски");
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("Ошибка при создании доски");
    }
  };

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center space-x-2">
        <div
          onClick={() => setIsOpen(s => !s)}
          className="cursor-pointer px-3 py-2 border rounded flex items-center space-x-2 bg-white hover:bg-gray-50"
        >
          <span>{selectedBoard ? selectedBoard.name : "Выберите доску"}</span>
          <ChevronDownIcon className="w-4 h-4" />
        </div>
      </div>

      {isOpen && (
        <div className="absolute mt-2 w-64 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
          {canCreate && (
            <button
              onClick={handleCreateBoard}
              className="btn-success flex items-center space-x-2"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Создать доску</span>
            </button>
          )}
          <div className="py-1">
            {/* Список досок */}
            {boards.map(b => (
              <button
                key={b.id}
                onClick={() => handleBoardSelect(b)}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 ${
                  selectedBoard?.id === b.id ? "bg-blue-50 text-blue-600" : ""
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
