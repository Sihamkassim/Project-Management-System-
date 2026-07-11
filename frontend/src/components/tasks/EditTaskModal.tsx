import React, { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { X, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import api from '../../services/api';

const taskSchema = z.object({
  title: z.string().min(3, 'Task title must be at least 3 characters'),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignee_id: z.string().optional(),
});

type TaskForm = z.infer<typeof taskSchema>;

interface EditTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: any | null;
  projectId: string;
  projectOwnerId?: string;
}

import { useAuthStore } from '../../../src/store/authStore';

export const EditTaskModal: React.FC<EditTaskModalProps> = ({ open, onOpenChange, task, projectId, projectOwnerId }) => {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { user } = useAuthStore();
  const isOwner = user && projectOwnerId && user.id === projectOwnerId;
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<TaskForm>({
    resolver: zodResolver(taskSchema),
  });

  useEffect(() => {
    if (task && open) {
      setConfirmDelete(false);
      reset({
        title: task.title,
        description: task.description || '',
        priority: task.priority || 'medium',
        assignee_id: task.assignee_id || '',
      });
    }
  }, [task, open, reset]);

  const { data: members = [] } = useQuery({
    queryKey: ['project_members', projectId],
    queryFn: async () => {
      const response = await api.get(`/projects/${projectId}/members`);
      return response.data.data;
    },
    enabled: open,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: TaskForm) => {
      const response = await api.put(`/tasks/${task.id}`, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      onOpenChange(false);
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to update task');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete(`/tasks/${task.id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      onOpenChange(false);
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to delete task');
    },
  });

  const onSubmit = (data: any) => {
    setError(null);
    updateMutation.mutate(data);
  };

  if (!task) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-slate-200 bg-white p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg md:w-full dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col space-y-1.5 text-center sm:text-left">
            <Dialog.Title className="text-lg font-semibold leading-none tracking-tight text-slate-900 dark:text-slate-50">
              Edit Task
            </Dialog.Title>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <Input
                label="Task Title"
                {...register('title')}
                error={errors.title?.message}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Description (Optional)
              </label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                {...register('description')}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                {...register('priority')}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            {isOwner && (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Assignee
                </label>
                <select
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                  {...register('assignee_id')}
                >
                  <option value="">Unassigned</option>
                  {members.filter((m: any) => m.status === 'accepted' || m.role === 'owner').map((m: any) => (
                    <option key={m.id} value={m.id}>{m.full_name || m.username}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-between pt-4">
              <Button 
                type="button" 
                variant="outline" 
                className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 border-red-200 dark:border-red-900/50 mt-2 sm:mt-0"
                onClick={() => {
                  if (confirmDelete) {
                    deleteMutation.mutate();
                  } else {
                    setConfirmDelete(true);
                    setTimeout(() => setConfirmDelete(false), 3000);
                  }
                }}
                isLoading={deleteMutation.isPending}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {confirmDelete ? 'Confirm Delete' : 'Delete'}
              </Button>
              <div className="flex space-x-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={isSubmitting || updateMutation.isPending}>
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
          
          <Dialog.Close asChild>
            <button
              className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-slate-100 data-[state=open]:text-slate-500 dark:ring-offset-slate-950 dark:focus:ring-emerald-500 dark:data-[state=open]:bg-slate-800 dark:data-[state=open]:text-slate-400"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
