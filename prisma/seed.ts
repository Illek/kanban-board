import { PrismaClient, UserRole, TaskStatus, TaskPriority, MaterialType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Очистка базы данных...')
  
  // Очищаем базу в правильном порядке (с учётом внешних ключей)
  await prisma.taskMaterial.deleteMany({})
  await prisma.comment.deleteMany({})
  await prisma.permission.deleteMany({})
  await prisma.task.deleteMany({})
  await prisma.material.deleteMany({})
  await prisma.column.deleteMany({})
  await prisma.boardMember.deleteMany({})
  await prisma.board.deleteMany({})
  await prisma.user.deleteMany({})

  console.log('👥 Создание пользователей...')
  
  // Создаём пользователей
  const admin = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Администратор',
      role: UserRole.ADMIN,
    },
  })

  const manager = await prisma.user.create({
    data: {
      email: 'manager@example.com',
      name: 'Менеджер Проектов',
      role: UserRole.MANAGER,
    },
  })

  const executor = await prisma.user.create({
    data: {
      email: 'executor@example.com',
      name: 'Исполнитель',
      role: UserRole.EXECUTOR,
    },
  })

  console.log('📋 Создание досок...')

  // Создаём доски
  const mainBoard = await prisma.board.create({
    data: {
      name: 'Основной проект',
      description: 'Главная доска для текущих задач',
      ownerId: admin.id,
    },
  })

  const marketingBoard = await prisma.board.create({
    data: {
      name: 'Маркетинг',
      description: 'Задачи по маркетингу и продвижению',
      ownerId: manager.id,
    },
  })

  // Добавляем участников к доскам
  await prisma.boardMember.createMany({
    data: [
      { boardId: mainBoard.id, userId: admin.id },
      { boardId: mainBoard.id, userId: manager.id },
      { boardId: mainBoard.id, userId: executor.id },
      { boardId: marketingBoard.id, userId: manager.id },
      { boardId: marketingBoard.id, userId: executor.id },
    ],
  })

  console.log('📝 Создание колонок...')

  // Создаём колонки для основной доски
  const todoColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: 'К выполнению',
      position: 1,
      status: TaskStatus.TODO,
      color: '#e3f2fd',
    },
  })

  const inProgressColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: 'В работе',
      position: 2,
      status: TaskStatus.IN_PROGRESS,
      color: '#fff3e0',
    },
  })

  const reviewColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: 'На проверке',
      position: 3,
      status: TaskStatus.REVIEW,
      color: '#f3e5f5',
    },
  })

  const doneColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: 'Выполнено',
      position: 4,
      status: TaskStatus.DONE,
      color: '#e8f5e8',
    },
  })

  // Создаём колонки для маркетинговой доски
  await prisma.column.createMany({
    data: [
      {
        boardId: marketingBoard.id,
        name: 'Идеи',
        position: 1,
        status: TaskStatus.TODO,
        color: '#e3f2fd',
      },
      {
        boardId: marketingBoard.id,
        name: 'В работе',
        position: 2,
        status: TaskStatus.IN_PROGRESS,
        color: '#fff3e0',
      },
      {
        boardId: marketingBoard.id,
        name: 'Готово',
        position: 3,
        status: TaskStatus.DONE,
        color: '#e8f5e8',
      },
    ],
  })

  console.log('📚 Создание материалов...')

  // Создаём материалы
  const brandGuide = await prisma.material.create({
    data: {
      name: 'Гайдлайн по брендингу',
      type: MaterialType.FILE,
      content: '/files/brand-guidelines.pdf',
      description: 'Основные принципы брендинга компании',
      tags: JSON.stringify(['брендинг', 'дизайн']),
      isTemplate: true,
      createdBy: manager.id,
    },
  })

  const apiDocs = await prisma.material.create({
    data: {
      name: 'API документация',
      type: MaterialType.LINK,
      content: 'https://docs.example.com/api',
      description: 'Полная документация по API',
      tags: JSON.stringify(['api', 'documentation']),
      isTemplate: false,
      createdBy: admin.id,
    },
  })

  const techSpec = await prisma.material.create({
    data: {
      name: 'Техническое задание',
      type: MaterialType.TEXT,
      content: 'Создать систему управления задачами с возможностью...',
      description: 'ТЗ на разработку CRM системы',
      tags: JSON.stringify(['тз', 'требования']),
      isTemplate: false,
      createdBy: manager.id,
    },
  })

  console.log('✅ Создание задач...')

  // Создаём задачи
  const task1 = await prisma.task.create({
    data: {
      title: 'Создать дизайн главной страницы',
      description: 'Разработать макет главной страницы с учетом брендинга',
      status: TaskStatus.TODO,
      priority: TaskPriority.HIGH,
      boardId: mainBoard.id,
      columnId: todoColumn.id,
      assigneeId: executor.id,
      createdBy: manager.id,
      tags: JSON.stringify(['дизайн', 'ui/ux']),
      dueDate: new Date('2025-09-20'),
      estimatedHours: 8,
      position: 1,
    },
  })

  const task2 = await prisma.task.create({
    data: {
      title: 'Настроить базу данных',
      description: 'Создать схему БД и настроить подключение',
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.URGENT,
      boardId: mainBoard.id,
      columnId: inProgressColumn.id,
      assigneeId: admin.id,
      createdBy: admin.id,
      tags: JSON.stringify(['backend', 'database']),
      dueDate: new Date('2025-09-18'),
      estimatedHours: 4,
      actualHours: 2,
      position: 1,
    },
  })

  // Связываем задачи с материалами
  await prisma.taskMaterial.createMany({
    data: [
      { taskId: task1.id, materialId: brandGuide.id },
      { taskId: task2.id, materialId: apiDocs.id },
      { taskId: task2.id, materialId: techSpec.id },
    ],
  })

  console.log('🔐 Создание прав доступа...')

  // Создаём права доступа
  await prisma.permission.createMany({
    data: [
      {
        userId: admin.id,
        boardId: mainBoard.id,
        canView: true,
        canEdit: true,
        canDelete: true,
        canManageUsers: true,
      },
      {
        userId: manager.id,
        boardId: mainBoard.id,
        canView: true,
        canEdit: true,
        canDelete: false,
        canManageUsers: false,
      },
      {
        userId: executor.id,
        boardId: mainBoard.id,
        canView: true,
        canEdit: false,
        canDelete: false,
        canManageUsers: false,
      },
      {
        userId: manager.id,
        boardId: marketingBoard.id,
        canView: true,
        canEdit: true,
        canDelete: true,
        canManageUsers: true,
      },
      {
        userId: executor.id,
        boardId: marketingBoard.id,
        canView: true,
        canEdit: true,
        canDelete: false,
        canManageUsers: false,
      },
    ],
  })

  console.log('💬 Создание комментариев...')

  // Создаём комментарии
  await prisma.comment.createMany({
    data: [
      {
        taskId: task1.id,
        authorId: manager.id,
        content: 'Не забудьте использовать фирменные цвета!',
      },
      {
        taskId: task2.id,
        authorId: admin.id,
        content: 'Настройка почти завершена, осталось добавить индексы',
      },
    ],
  })

  console.log('🎉 Seed данные успешно созданы!')
  console.log(`👥 Создано пользователей: 3`)
  console.log(`📋 Создано досок: 2`)
  console.log(`📝 Создано колонок: 7`)
  console.log(`✅ Создано задач: 2`)
  console.log(`📚 Создано материалов: 3`)
  console.log(`💬 Создано комментариев: 2`)
}

main()
  .catch((e) => {
    console.error('❌ Ошибка при создании seed данных:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })