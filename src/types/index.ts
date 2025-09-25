// Импортируем типы из Prisma
import type {
  User as PrismaUser,
  Board as PrismaBoard,
  Column as PrismaColumn,
  Task as PrismaTask,
  Material as PrismaMaterial,
  Comment as PrismaComment,
  Permission as PrismaPermission,
  Role as PrismaRole,
  UserRoleAssignment as PrismaUserRoleAssignment,
} from "@prisma/client";

import {
  UserRole,
  TaskStatus,
  TaskPriority,
  MaterialType,
} from "@prisma/client";

// Расширяем типы Prisma для поддержки дополнительных полей
export interface User extends Omit<PrismaUser, "password"> {
  password?: string; // Делаем пароль опциональным для клиентской стороны
}

export type Board = PrismaBoard;
export type Column = PrismaColumn;
export type Task = PrismaTask;
export type Material = PrismaMaterial;
export type Comment = PrismaComment;
export type Permission = PrismaPermission;
export type Role = PrismaRole;
export type UserRoleAssignment = PrismaUserRoleAssignment;

// Реэкспортируем энумы
export { UserRole, TaskStatus, TaskPriority, MaterialType };

// API ответы
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Пагинация
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Фильтры для задач
export interface TaskFilters {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  assigneeId?: string;
  createdBy?: string;
  tags?: string[];
  dueDate?: {
    from?: Date;
    to?: Date;
  };
}

// Статистика доски
export interface BoardStats {
  totalTasks: number;
  tasksByStatus: Record<TaskStatus, number>;
  tasksByPriority: Record<TaskPriority, number>;
  overdueTasks: number;
  completedThisWeek: number;
}

// Типы для аутентификации
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token?: string; // Для будущей реализации JWT
}

// Типы для форм
export interface UserFormData {
  name: string;
  email: string;
  password?: string;
  role?: UserRole;
}

// Типы для компонентов
export interface UserWithRoles extends User {
  roles?: {
    id: string;
    role: Role;
  }[];
}

// Утилиты для TypeScript
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type Required<T, K extends keyof T> = T & Required<Pick<T, K>>;
