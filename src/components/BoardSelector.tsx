// src/components/BoardSelector.tsx
"use client";

import { useState } from "react";
import { Board, User } from "@/types";
import { ChevronDownIcon } from "@heroicons/react/24/outline";

interface BoardSelectorProps {
  boards: Board[];
  selectedBoard: Board | null;
  onBoardSelect: (board: Board) => void;
  onBoardCreated?: (board: Board) => void;
  onBoardDeleted?: (boardId: string) => void;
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
        body: JSON.stringify({ name: name.trim(), ownerId: currentUser.id }),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        console.log("Доска создана:", json.data);
        if (onBoardCreated) {
          onBoardCreated(json.data);
        }
        alert("Доска успешно создана!");
      } else {
        alert(json.message || "Ошибка создания доски");
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("Ошибка при создании доски");
    }
  };

  const handleDeleteBoard = async () => {
    if (!selectedBoard) {
      alert("Нет выбранной доски для удаления.");
      return;
    }

    if (!confirm("Удалить текущую доску со всеми колонками и задачами?"))
      return;

    try {
      const res = await fetch(`/api/boards/${selectedBoard.id}`, {
        method: "DELETE",
      });

      const json = await res.json();

      if (res.ok && json.success) {
        console.log("Доска удалена:", selectedBoard.id);
        if (onBoardDeleted) {
          onBoardDeleted(selectedBoard.id);
        }
        alert("Доска успешно удалена!");
      } else {
        alert(json.message || "Ошибка удаления доски");
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("Ошибка при удалении доски");
    }
  };

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center space-x-2">
        <div
          onClick={() => setIsOpen(s => !s)}
          className="cursor-pointer px-3 py-2 border rounded flex items-center space-x-2"
        >
          <span>{selectedBoard ? selectedBoard.name : "Выберите доску"}</span>
          <ChevronDownIcon className="w-4 h-4" />
        </div>

        <button
          onClick={handleCreateBoard}
          className="px-3 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors"
        >
          ➕ Новая доска
        </button>

        <button
          onClick={handleDeleteBoard}
          className="px-3 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
          disabled={boards.length <= 1}
          title={
            boards.length <= 1
              ? "Нельзя удалить последнюю доску"
              : "Удалить текущую доску"
          }
        >
          🗑 Удалить доску
        </button>
      </div>

      {isOpen && (
        <div className="absolute mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
          <div className="py-1">
            {boards.map(b => (
              <button
                key={b.id}
                onClick={() => handleBoardSelect(b)}
                className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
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
