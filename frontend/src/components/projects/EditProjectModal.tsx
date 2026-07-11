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
import { useNavigate } from 'react-router-dom';
import { useDebounce } from '../../hooks/useDebounce';

const UserSearchResults = ({ query, onSelect }: { query: string, onSelect: (email: string) => void }) => {
  const debouncedQuery = useDebounce(query, 300);
  const { data: users, isLoading } = useQuery({
    queryKey: ['users_search', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery || debouncedQuery.trim().length === 0) return [];
      const response = await api.get(`/users/search?q=${encodeURIComponent(debouncedQuery)}`);
      return response.data.data;
    },
    enabled: !!debouncedQuery && debouncedQuery.trim().length > 0
  });

  if (isLoading) return <div className="p-3 text-sm text-slate-500">Searching...</div>;
  if (!users || users.length === 0) return <div className="p-3 text-sm text-slate-500">No users found.</div>;

  return (
    <ul className="py-1">
      {users.map((user: any) => (
        <li 
          key={user.id} 
          onClick={() => onSelect(user.email)}
          className="px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex flex-col"
        >
          <span className="text-sm font-medium text-slate-900 dark:text-white">{user.full_name || user.username}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{user.email}</span>
        </li>
      ))}
    </ul>
  );
};

const projectSchema = z.object({
  name: z.string().min(3, 'Project name must be at least 3 characters'),
  description: z.string().optional(),
});

type ProjectForm = z.infer<typeof projectSchema>;

interface EditProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: any | null;
}

export const EditProjectModal: React.FC<EditProjectModalProps> = ({ open, onOpenChange, project }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'team'>('general');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
  });

  useEffect(() => {
    if (project && open) {
      setConfirmDelete(false);
      reset({
        name: project.name,
        description: project.description || '',
      });
    }
  }, [project, open, reset]);

  const updateMutation = useMutation({
    mutationFn: async (data: ProjectForm) => {
      const response = await api.put(`/projects/${project.id}`, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['project', project.id] });
      onOpenChange(false);
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to update project');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete(`/projects/${project.id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      onOpenChange(false);
      navigate('/projects');
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to delete project');
    },
  });

  const onSubmit = (data: ProjectForm) => {
    setError(null);
    updateMutation.mutate(data);
  };

  const { data: members = [], isLoading: isMembersLoading } = useQuery({
    queryKey: ['project_members', project?.id],
    queryFn: async () => {
      const response = await api.get(`/projects/${project.id}/members`);
      return response.data.data;
    },
    enabled: open && !!project && activeTab === 'team',
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/projects/${project.id}/members`, { email: inviteEmail });
      return response.data;
    },
    onSuccess: () => {
      setInviteMessage('Invitation sent successfully!');
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['project_members', project.id] });
      setTimeout(() => setInviteMessage(null), 3000);
      setError(null);
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to send invitation');
    }
  });

  if (!project) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-slate-200 bg-white p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg md:w-full dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col space-y-1.5 text-center sm:text-left">
            <Dialog.Title className="text-lg font-semibold leading-none tracking-tight text-slate-900 dark:text-slate-50">
              Edit Project Settings
            </Dialog.Title>
          </div>

          <div className="space-y-4 py-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200">
                {error}
              </div>
            )}

            <div className="flex border-b border-slate-200 dark:border-slate-800 mb-4">
              <button
                type="button"
                className={`py-2 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'general' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                onClick={() => setActiveTab('general')}
              >
                General
              </button>
              <button
                type="button"
                className={`py-2 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'team' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                onClick={() => setActiveTab('team')}
              >
                Team
              </button>
            </div>

            {activeTab === 'general' && (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                  <Input
                    label="Project Name"
                    {...register('name')}
                    error={errors.name?.message}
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
                <div className="flex flex-col-reverse sm:flex-row sm:justify-between pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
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
                    {confirmDelete ? 'Click to Confirm Delete' : 'Delete Project'}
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
            )}

            {activeTab === 'team' && (
              <div className="space-y-4">
                <div className="relative flex space-x-2">
                  <div className="flex-1 relative">
                    <Input
                      placeholder="Search user by email or name..."
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full"
                    />
                    {inviteEmail.trim().length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
                        <UserSearchResults 
                          query={inviteEmail} 
                          onSelect={(email) => setInviteEmail(email)} 
                        />
                      </div>
                    )}
                  </div>
                  <Button type="button" onClick={() => inviteMutation.mutate()} isLoading={inviteMutation.isPending}>
                    Invite
                  </Button>
                </div>
                {inviteMessage && (
                  <p className="text-sm text-emerald-600 dark:text-emerald-400">{inviteMessage}</p>
                )}
                <div className="mt-4">
                  <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Current Members</h4>
                  {isMembersLoading ? (
                    <p className="text-sm text-slate-500">Loading...</p>
                  ) : (
                    <ul className="space-y-2">
                      {members.map((m: any) => (
                        <li key={m.id} className="flex justify-between items-center p-2 bg-slate-50 dark:bg-slate-800/50 rounded-md border border-slate-100 dark:border-slate-800">
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{m.full_name || m.username}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{m.email}</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            m.role === 'owner' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                            m.status === 'pending' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          }`}>
                            {m.role === 'owner' ? 'Owner' : m.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
          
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
