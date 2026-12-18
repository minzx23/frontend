import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { type TodoListPage, type TodoListParams, todoQueryKeys } from '@/entities/todo';
import { apiClient, isApiError, useAuthSession } from '@/shared/api';

// 화면에서 날짜별로 묶고 카테고리로 거르므로 마지막 페이지까지 이어 받는다
async function getAllTodoPages(params: TodoListParams): Promise<TodoListPage> {
  const todo: TodoListPage['todo'] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<TodoListPage>('/todos', { params: { ...params, page } });
    todo.push(...response.data.todo);
    const { size, totalElements } = response.data;
    if (response.data.todo.length === 0 || (page + 1) * size >= totalElements) {
      return { ...response.data, todo };
    }
  }
}

export function useAllTodoPages(params: TodoListParams) {
  const authenticated = useAuthSession((state) => state.status === 'authenticated');
  return useQuery({
    queryKey: [...todoQueryKeys.list(params), 'all'],
    queryFn: () => getAllTodoPages(params),
    enabled: authenticated,
    placeholderData: keepPreviousData,
    retry: (count, error) =>
      !(isApiError(error) && error.status >= 400 && error.status < 500) && count < 3,
  });
}
