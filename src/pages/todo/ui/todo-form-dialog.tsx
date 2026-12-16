import type { TodoDetail } from '@/entities/todo';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  IconButton,
} from '@/shared/ui';

import { type TodoFormValues, toTodoFormValues } from '../model/todo-form';
import { TodoForm } from './todo-form';

export type TodoFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  todo?: TodoDetail | null;
  categories: { categoryId: number; name: string }[];
  categoriesLoaded?: boolean;
  onSubmit: (values: TodoFormValues) => Promise<void> | void;
};

export function TodoFormDialog({
  open,
  onOpenChange,
  todo,
  categories,
  categoriesLoaded,
  onSubmit,
}: TodoFormDialogProps) {
  const mode = todo ? 'edit' : 'create';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]" aria-describedby={undefined}>
        <DialogHeader className="flex-row items-center justify-between">
          <DialogTitle className="text-heading-3">
            {mode === 'create' ? 'To-do 등록' : 'To-do 수정'}
          </DialogTitle>
          <DialogClose asChild>
            <IconButton icon="close" aria-label="닫기" />
          </DialogClose>
        </DialogHeader>

        <TodoForm
          // 같은 To-do도 서버 값이 바뀌면 최신 값으로 폼을 다시 만든다
          key={todo ? JSON.stringify(todo) : 'new'}
          mode={mode}
          categories={categories}
          categoriesLoaded={categoriesLoaded}
          defaultValues={todo ? toTodoFormValues(todo) : undefined}
          onCancel={() => onOpenChange(false)}
          onSubmit={async (values) => {
            try {
              await onSubmit(values);
              onOpenChange(false);
            } catch {
              // 실패하면 다시 시도할 수 있도록 열어 둔다
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
