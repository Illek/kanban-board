'use client';

import { useState } from 'react';
import { Board } from '@/types';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

interface BoardSelectorProps {
  boards: Board[];
  selectedBoard: Board;
  onBoardSelect: (board: Board) => void;
}

export function BoardSelector({ 
  boards, 
  selectedBoard, 
  onBoardSelect 
}: BoardSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleBoardSelect = (board: Board) => {
    onBoardSelect(board);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 transition-colors"
      >
        <span className="text-sm font-medium text-gray-900">
          {selectedBoard.name}
        </span>
        <ChevronDownIcon 
          className={`w-4 h-4 text-gray-500 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`} 
        />
      </button>

      {isOpen && (
        <>
          {/* Overlay для закрытия при клике вне */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown меню */}
          <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-md shadow-lg z-20">
            <div className="py-1">
              {boards.map(board => (
                <button
                  key={board.id}
                  onClick={() => handleBoardSelect(board)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors ${
                    board.id === selectedBoard.id 
                      ? 'bg-blue-50 text-blue-700' 
                      : 'text-gray-900'
                  }`}
                >
                  <div>
                    <div className="font-medium">{board.name}</div>
                    {board.description && (
                      <div className="text-gray-500 text-xs mt-1 line-clamp-2">
                        {board.description}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}