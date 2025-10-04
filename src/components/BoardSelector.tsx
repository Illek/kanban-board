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

        <button onClick={handleCreateBoard} className="btn-success">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 16 16"
          >
            <path
              fill="#efefefff"
              d="M7.5 4a.5.5 0 0 1 .5.5V7h2.5a.5.5 0 0 1 0 1H8v2.5a.5.5 0 0 1-1 0V8H4.5a.5.5 0 0 1 0-1H7V4.5a.5.5 0 0 1 .5-.5"
            />
            <path
              fill="#efefefff"
              fillRule="evenodd"
              d="M0 6.4c0-2.24 0-3.36.436-4.22A4.03 4.03 0 0 1 2.186.43c.856-.436 1.98-.436 4.22-.436h2.2c2.24 0 3.36 0 4.22.436c.753.383 1.36.995 1.75 1.75c.436.856.436 1.98.436 4.22v2.2c0 2.24 0 3.36-.436 4.22a4.03 4.03 0 0 1-1.75 1.75c-.856.436-1.98.436-4.22.436h-2.2c-2.24 0-3.36 0-4.22-.436a4.03 4.03 0 0 1-1.75-1.75C0 11.964 0 10.84 0 8.6zM6.4 1h2.2c1.14 0 1.93 0 2.55.051c.605.05.953.142 1.22.276a3.02 3.02 0 0 1 1.31 1.31c.134.263.226.611.276 1.22c.05.617.051 1.41.051 2.55v2.2c0 1.14 0 1.93-.051 2.55c-.05.605-.142.953-.276 1.22a3 3 0 0 1-1.31 1.31c-.263.134-.611.226-1.22.276c-.617.05-1.41.051-2.55.051H6.4c-1.14 0-1.93 0-2.55-.05c-.605-.05-.953-.143-1.22-.277a3 3 0 0 1-1.31-1.31c-.134-.263-.226-.61-.276-1.22c-.05-.617-.051-1.41-.051-2.55v-2.2c0-1.14 0-1.93.051-2.55c.05-.605.142-.953.276-1.22a3.02 3.02 0 0 1 1.31-1.31c.263-.134.611-.226 1.22-.276C4.467 1.001 5.26 1 6.4 1"
              clipRule="evenodd"
            />
          </svg>
          создать доску
        </button>

        <button
          onClick={handleDeleteBoard}
          className="btn-danger"
          disabled={boards.length <= 1}
          title={
            boards.length <= 1
              ? "Нельзя удалить последнюю доску"
              : "Удалить текущую доску"
          }
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
          >
            <path
              fill="#efefefff"
              d="M7 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2h4a1 1 0 1 1 0 2h-1.069l-.867 12.142A2 2 0 0 1 17.069 22H6.93a2 2 0 0 1-1.995-1.858L4.07 8H3a1 1 0 0 1 0-2h4V4zm2 2h6V4H9v2zM6.074 8l.857 12H17.07l.857-12H6.074zM10 10a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1z"
            />
          </svg>
          Удалить доску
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
