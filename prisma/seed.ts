import {
  PrismaClient,
  UserRole,
  TaskStatus,
  TaskPriority,
  MaterialType,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Очистка базы данных...");

  // Очищаем базу в правильном порядке (с учётом внешних ключей)
  await prisma.taskMaterial.deleteMany({});
  await prisma.comment.deleteMany({});
  await prisma.permission.deleteMany({});
  await prisma.task.deleteMany({});
  await prisma.material.deleteMany({});
  await prisma.column.deleteMany({});
  await prisma.boardMember.deleteMany({});
  await prisma.board.deleteMany({});
  await prisma.rolePermission.deleteMany({});
  await prisma.userRoleAssignment.deleteMany({});
  await prisma.role.deleteMany({});
  await prisma.systemPermission.deleteMany({});
  await prisma.user.deleteMany({});

  console.log("👥 Создание пользователей...");

  // Создаём пользователей
  const admin = await prisma.user.create({
    data: {
      email: "admin@example.com",
      name: "Администратор",
      role: UserRole.ADMIN,
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: "manager@example.com",
      name: "Менеджер Проектов",
      role: UserRole.MANAGER,
    },
  });

  const executor = await prisma.user.create({
    data: {
      email: "executor@example.com",
      name: "Исполнитель",
      role: UserRole.EXECUTOR,
    },
  });

  console.log("📋 Создание досок...");

  // Создаём доски
  const mainBoard = await prisma.board.create({
    data: {
      name: "Основной проект",
      description: "Главная доска для текущих задач",
      ownerId: admin.id,
    },
  });

  const marketingBoard = await prisma.board.create({
    data: {
      name: "Маркетинг",
      description: "Задачи по маркетингу и продвижению",
      ownerId: manager.id,
    },
  });

  // Добавляем участников к доскам
  await prisma.boardMember.createMany({
    data: [
      { boardId: mainBoard.id, userId: admin.id },
      { boardId: mainBoard.id, userId: manager.id },
      { boardId: mainBoard.id, userId: executor.id },
      { boardId: marketingBoard.id, userId: manager.id },
      { boardId: marketingBoard.id, userId: executor.id },
    ],
  });

  console.log("📝 Создание колонок...");

  // Создаём колонки для основной доски
  const todoColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: "К выполнению",
      position: 1,
      status: TaskStatus.TODO,
      color: "#e3f2fd",
    },
  });

  const inProgressColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: "В работе",
      position: 2,
      status: TaskStatus.IN_PROGRESS,
      color: "#fff3e0",
    },
  });

  const reviewColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: "На проверке",
      position: 3,
      status: TaskStatus.REVIEW,
      color: "#f3e5f5",
    },
  });

  const doneColumn = await prisma.column.create({
    data: {
      boardId: mainBoard.id,
      name: "Выполнено",
      position: 4,
      status: TaskStatus.DONE,
      color: "#e8f5e8",
    },
  });

  // Создаём колонки для маркетинговой доски
  await prisma.column.createMany({
    data: [
      {
        boardId: marketingBoard.id,
        name: "Идеи",
        position: 1,
        status: TaskStatus.TODO,
        color: "#e3f2fd",
      },
      {
        boardId: marketingBoard.id,
        name: "В работе",
        position: 2,
        status: TaskStatus.IN_PROGRESS,
        color: "#fff3e0",
      },
      {
        boardId: marketingBoard.id,
        name: "Готово",
        position: 3,
        status: TaskStatus.DONE,
        color: "#e8f5e8",
      },
    ],
  });

  console.log("📚 Создание материалов...");

  // Создаём материалы
  const brandGuide = await prisma.material.create({
    data: {
      name: "Гайдлайн по брендингу",
      type: MaterialType.FILE,
      content: "/files/brand-guidelines.pdf",
      description: "Основные принципы брендинга компании",
      tags: JSON.stringify(["брендинг", "дизайн"]),
      isTemplate: true,
      createdBy: manager.id,
    },
  });

  const apiDocs = await prisma.material.create({
    data: {
      name: "API документация",
      type: MaterialType.LINK,
      content: "https://docs.example.com/api",
      description: "Полная документация по API",
      tags: JSON.stringify(["api", "documentation"]),
      isTemplate: false,
      createdBy: admin.id,
    },
  });

  const techSpec = await prisma.material.create({
    data: {
      name: "Техническое задание",
      type: MaterialType.TEXT,
      content: "Создать систему управления задачами с возможностью...",
      description: "ТЗ на разработку CRM системы",
      tags: JSON.stringify(["тз", "требования"]),
      isTemplate: false,
      createdBy: manager.id,
    },
  });

  console.log("✅ Создание задач...");

  // Создаём задачи
  const task1 = await prisma.task.create({
    data: {
      title: "Создать дизайн главной страницы",
      description: "Разработать макет главной страницы с учетом брендинга",
      status: TaskStatus.TODO,
      priority: TaskPriority.HIGH,
      boardId: mainBoard.id,
      columnId: todoColumn.id,
      assigneeId: executor.id,
      createdBy: manager.id,
      tags: JSON.stringify(["дизайн", "ui/ux"]),
      dueDate: new Date("2025-09-20"),
      estimatedHours: 8,
      position: 1,
    },
  });

  const task2 = await prisma.task.create({
    data: {
      title: "Настроить базу данных",
      description: "Создать схему БД и настроить подключение",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.URGENT,
      boardId: mainBoard.id,
      columnId: inProgressColumn.id,
      assigneeId: admin.id,
      createdBy: admin.id,
      tags: JSON.stringify(["backend", "database"]),
      dueDate: new Date("2025-09-18"),
      estimatedHours: 4,
      actualHours: 2,
      position: 1,
    },
  });

  // Связываем задачи с материалами
  await prisma.taskMaterial.createMany({
    data: [
      { taskId: task1.id, materialId: brandGuide.id },
      { taskId: task2.id, materialId: apiDocs.id },
      { taskId: task2.id, materialId: techSpec.id },
    ],
  });

  console.log("🔐 Создание прав доступа...");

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
  });

  console.log("👩‍🚀 Добавляем системные разрешения...");

  // Сначала создаём системные разрешения
  const systemPermissions = [
    { key: "user.manage", description: "Управление пользователями" },
    { key: "role.manage", description: "Управление ролями" },
    { key: "task.full", description: "Полные права на задачи" },
    { key: "gallery.full", description: "Полные права на галерею" },
    { key: "settings.manage", description: "Управление настройками" },

    // ✅ добавлены недостающие ключи
    { key: "column.create", description: "Создание колонок" },
    { key: "column.delete", description: "Удаление колонок" },
    { key: "column.update", description: "Редактирование колонок" },
    { key: "board.create", description: "Создание досок" },
    { key: "board.delete", description: "Удаление досок" },
    { key: "board.update", description: "Редактирование досок" },
    { key: "board.invite", description: "Добавление участников доски" },
    { key: "board.view", description: "Просмотр досок" },

    // существующие ниже
    { key: "task.create", description: "Создание задач" },
    { key: "task.view.own", description: "Просмотр своих задач" },
    { key: "task.chat", description: "Чат в задачах" },
    {
      key: "task.download.result",
      description: "Скачивание результатов задач",
    },
    { key: "task.view.team", description: "Просмотр задач команды" },
    { key: "task.assign.designer", description: "Назначение дизайнеров" },
    { key: "user.add.designer", description: "Добавление дизайнеров" },
    { key: "task.reassign", description: "Переназначение задач" },
    { key: "gallery.view.team", description: "Просмотр галереи команды" },
    { key: "task.take", description: "Взятие задач в работу" },
    { key: "task.view.assigned", description: "Просмотр назначенных задач" },
    {
      key: "task.edit.progress",
      description: "Редактирование прогресса задач",
    },
    { key: "task.set.deadline", description: "Установка дедлайнов" },
    { key: "task.upload.result", description: "Загрузка результатов" },
    { key: "gallery.view.own", description: "Просмотр своей галереи" },
    { key: "task.edit.own", description: "Редактирование своих задач" },
    { key: "gallery.view.shared", description: "Просмотр общей галереи" },
  ];

  // Создаём системные разрешения
  for (const perm of systemPermissions) {
    await prisma.systemPermission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: perm,
    });
  }

  console.log("👩‍🚀 Добавляем дефолтные роли");

  // Создаём роли
  const adminRole = await prisma.role.upsert({
    where: { name: "Admin" },
    update: {},
    create: {
      name: "Admin",
      description: "Администратор",
    },
  });

  const guestRole = await prisma.role.upsert({
    where: { name: "Guest" },
    update: {},
    create: {
      name: "Guest",
      description: "Гостевая роль",
    },
  });

  const teamLeadBuyersRole = await prisma.role.upsert({
    where: { name: "TeamLead Buyers" },
    update: {},
    create: {
      name: "TeamLead Buyers",
      description: "Тимлид покупателей",
    },
  });

  const teamLeadDesignersRole = await prisma.role.upsert({
    where: { name: "TeamLead Designers" },
    update: {},
    create: {
      name: "TeamLead Designers",
      description: "Тимлид дизайнеров",
    },
  });

  const designerRole = await prisma.role.upsert({
    where: { name: "Designer" },
    update: {},
    create: {
      name: "Designer",
      description: "Дизайнер",
    },
  });

  const buyerRole = await prisma.role.upsert({
    where: { name: "Buyer" },
    update: {},
    create: {
      name: "Buyer",
      description: "Покупатель",
    },
  });

  // Назначаем разрешения ролям
  console.log("🔐 Назначаем разрешения ролям...");

  // Admin - все права
  const adminPermissions = [
    "user.manage",
    "role.manage",
    "task.full",
    "gallery.full",
    "settings.manage",
  ];

  for (const permKey of adminPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionKey: {
          roleId: adminRole.id,
          permissionKey: permKey,
        },
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionKey: permKey,
      },
    });
  }

  // Guest permissions
  const guestPermissions = [
    "task.create",
    "task.view.own",
    "task.chat",
    "task.download.result",
  ];

  for (const permKey of guestPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionKey: {
          roleId: guestRole.id,
          permissionKey: permKey,
        },
      },
      update: {},
      create: {
        roleId: guestRole.id,
        permissionKey: permKey,
      },
    });
  }

  // TeamLead Buyers permissions
  const teamLeadBuyersPermissions = [
    "task.create",
    "task.view.team",
    "task.assign.designer",
  ];

  for (const permKey of teamLeadBuyersPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionKey: {
          roleId: teamLeadBuyersRole.id,
          permissionKey: permKey,
        },
      },
      update: {},
      create: {
        roleId: teamLeadBuyersRole.id,
        permissionKey: permKey,
      },
    });
  }

  // TeamLead Designers permissions
  const teamLeadDesignersPermissions = [
    "user.add.designer",
    "task.assign.designer",
    "task.reassign",
    "task.view.team",
    "gallery.view.team",
  ];

  for (const permKey of teamLeadDesignersPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionKey: {
          roleId: teamLeadDesignersRole.id,
          permissionKey: permKey,
        },
      },
      update: {},
      create: {
        roleId: teamLeadDesignersRole.id,
        permissionKey: permKey,
      },
    });
  }

  // Designer permissions
  const designerPermissions = [
    "task.take",
    "task.view.assigned",
    "task.edit.progress",
    "task.set.deadline",
    "task.chat",
    "task.upload.result",
    "gallery.view.own",
  ];

  for (const permKey of designerPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionKey: {
          roleId: designerRole.id,
          permissionKey: permKey,
        },
      },
      update: {},
      create: {
        roleId: designerRole.id,
        permissionKey: permKey,
      },
    });
  }

  // Buyer permissions
  const buyerPermissions = [
    "task.create",
    "task.view.own",
    "task.edit.own",
    "task.chat",
    "gallery.view.own",
    "gallery.view.shared",
  ];

  for (const permKey of buyerPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionKey: {
          roleId: buyerRole.id,
          permissionKey: permKey,
        },
      },
      update: {},
      create: {
        roleId: buyerRole.id,
        permissionKey: permKey,
      },
    });
  }

  console.log("💬 Создание комментариев...");

  // Создаём комментарии
  await prisma.comment.createMany({
    data: [
      {
        taskId: task1.id,
        authorId: manager.id,
        content: "Не забудьте использовать фирменные цвета!",
      },
      {
        taskId: task2.id,
        authorId: admin.id,
        content: "Настройка почти завершена, осталось добавить индексы",
      },
    ],
  });

  console.log("🎉 Seed данные успешно созданы!");
  console.log(`👥 Создано пользователей: 3`);
  console.log(`📋 Создано досок: 2`);
  console.log(`📝 Создано колонок: 7`);
  console.log(`✅ Создано задач: 2`);
  console.log(`📚 Создано материалов: 3`);
  console.log(`💬 Создано комментариев: 2`);
}

main()
  .catch(e => {
    console.error("❌ Ошибка при создании seed данных:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
