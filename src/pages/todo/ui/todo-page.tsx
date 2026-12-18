import { useState } from 'react';
import { Outlet, useNavigate, useSearchParams } from 'react-router';

import { useTodos } from '@/entities/todo';

import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useRenameCategory,
} from '../api/category-query';
import type { Category } from '../model/category';
import {
  parseTodoSort,
  parseTodoView,
  type TodoListView as TodoListViewType,
  type TodoView,
  toTodoSearch,
} from '../model/todo-view';
import { CategoryManagerDialog } from './category-manager-dialog';
import { TodoSidebar } from './todo-sidebar';

export function TodoPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const view = parseTodoView(searchParams);
  const sort = parseTodoSort(searchParams);

  const todayCount = useTodos({ status: 'TODAY', size: 1 }).data?.totalElements ?? 0;
  const expectedCount = useTodos({ status: 'EXPECTED', size: 1 }).data?.totalElements ?? 0;
  const allCount = useTodos({ size: 1 }).data?.totalElements ?? 0;
  const categories = useCategories().data ?? [];
  const createCategory = useCreateCategory();
  const renameCategory = useRenameCategory();
  const deleteCategory = useDeleteCategory();
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  // 상세에 있어도 목록(/todo)으로 돌아가며 보기를 바꾼다
  const goToView = (next: TodoListViewType) => {
    navigate({ pathname: '/todo', search: toTodoSearch(next, sort).toString() });
  };

  const handleViewChange = (next: TodoView) => {
    if (next.type === 'CALENDAR') {
      navigate('/calendar');
      return;
    }
    goToView(next);
  };

  const handleAddCategory = async (name: string) => {
    await createCategory.mutateAsync(name);
  };

  const handleRenameCategory = async (category: Category, name: string) => {
    await renameCategory.mutateAsync({ categoryId: category.categoryId, name });
  };

  const handleDeleteCategory = async (category: Category) => {
    await deleteCategory.mutateAsync(category.categoryId);
    if (view.type === 'CATEGORY' && view.categoryId === category.categoryId) {
      goToView({ type: 'ALL' });
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-content grid-cols-[232px_1fr] items-start gap-32 py-48">
      <TodoSidebar
        view={view}
        counts={{ today: todayCount, expected: expectedCount, all: allCount }}
        categories={categories}
        onViewChange={handleViewChange}
        onManageCategories={() => setCategoryManagerOpen(true)}
      />

      <Outlet />

      <CategoryManagerDialog
        open={categoryManagerOpen}
        onOpenChange={setCategoryManagerOpen}
        categories={categories}
        onAdd={handleAddCategory}
        onRename={handleRenameCategory}
        onDelete={handleDeleteCategory}
      />
    </div>
  );
}
