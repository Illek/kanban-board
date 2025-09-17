import { prisma } from '../src/lib/prisma.js';
import { TaskStatus } from '@prisma/client';

async function createColumns() {
  try {
    // Получаем все доски
    const boards = await prisma.board.findMany();

    for (const board of boards) {
      // Проверяем, есть ли уже колонки для этой доски
      const existingColumns = await prisma.column.findMany({
        where: { boardId: board.id }
      });

      if (existingColumns.length === 0) {
        // Создаем базовые колонки
        const defaultColumns = [
          { name: 'К выполнению', status: TaskStatus.TODO, position: 0, color: '#e3f2fd' },
          { name: 'В работе', status: TaskStatus.IN_PROGRESS, position: 1, color: '#fff3e0' },
          { name: 'На проверке', status: TaskStatus.REVIEW, position: 2, color: '#f3e5f5' },
          { name: 'Выполнено', status: TaskStatus.DONE, position: 3, color: '#e8f5e8' }
        ];

        for (const columnData of defaultColumns) {
          await prisma.column.create({
            data: {
              boardId: board.id,
              ...columnData
            }
          });
        }

        console.log(`Созданы колонки для доски: ${board.name}`);
      } else {
        console.log(`Колонки для доски "${board.name}" уже существуют`);
      }
    }

    console.log('Колонки созданы успешно!');
  } catch (error) {
    console.error('Ошибка при создании колонок:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createColumns();