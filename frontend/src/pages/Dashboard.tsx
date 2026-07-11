import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { FolderKanban, CheckCircle2, Clock, Users, UserPlus } from 'lucide-react';
import api from '../services/api';
import { cn } from '../utils/cn';

import { useAuthStore } from '../store/authStore';

export const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get('/projects');
      return response.data.data;
    },
  });

  const { data: invitations = [], refetch: refetchInvitations } = useQuery({
    queryKey: ['invitations'],
    queryFn: async () => {
      const response = await api.get('/projects/invitations/pending');
      return response.data.data;
    },
  });

  const queryClient = useQueryClient();

  const handleInviteAction = async (projectId: string, action: 'accept' | 'decline') => {
    try {
      await api.put(`/projects/${projectId}/members`, { action });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      refetchInvitations();
    } catch (error) {
      console.error(error);
    }
  };

  const activeProjects = projects.filter((p: any) => p.status === 'active');
  const completedProjects = projects.filter((p: any) => p.status === 'completed');
  
  // Calculate total members across all projects (rough estimate based on member_count)
  const totalMembers = projects.reduce((acc: number, curr: any) => acc + (parseInt(curr.member_count) || 0), 0);

  const stats = [
    { title: 'Total Projects', value: projects.length, icon: FolderKanban, color: 'text-blue-500' },
    { title: 'Active Projects', value: activeProjects.length, icon: Clock, color: 'text-emerald-500' },
    { title: 'Completed Projects', value: completedProjects.length, icon: CheckCircle2, color: 'text-violet-500' },
    { title: 'Total Collaborators', value: totalMembers, icon: Users, color: 'text-orange-500' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Welcome back! Here's an overview of your projects and tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <Card key={idx} className="border-slate-200 dark:border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
               <div className="text-sm text-slate-500">Loading...</div>
            ) : (
              <div className="space-y-4">
                {projects.slice(0, 5).map((project: any) => (
                  <div key={project.id} className="flex items-center justify-between border-b border-slate-100 pb-4 last:border-0 last:pb-0 dark:border-slate-800">
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 rounded-md bg-emerald-100 flex items-center justify-center dark:bg-emerald-900/30">
                        <FolderKanban className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-2">
                          {project.name}
                          {project.user_id !== user?.id && (
                            <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                              Shared
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Created on {new Date(project.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className={cn("text-sm font-medium", project.status === 'active' ? "text-emerald-600 dark:text-emerald-400" : "text-slate-600")}>
                      {project.status}
                    </div>
                  </div>
                ))}
                {projects.length === 0 && (
                   <div className="text-sm text-slate-500">No projects yet.</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations</CardTitle>
            <CardDescription>Projects you have been invited to join.</CardDescription>
          </CardHeader>
          <CardContent>
            {invitations.length === 0 ? (
              <div className="text-sm text-slate-500 text-center py-8">
                <UserPlus className="h-8 w-8 mx-auto text-slate-300 mb-2 dark:text-slate-600" />
                No pending invitations.
              </div>
            ) : (
              <div className="space-y-4">
                {invitations.map((inv: any) => (
                  <div key={inv.id} className="flex items-center justify-between p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{inv.project_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Invited by <span className="font-semibold text-slate-700 dark:text-slate-300">{inv.owner_name}</span> ({inv.owner_email})
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" onClick={() => handleInviteAction(inv.project_id, 'accept')}>Accept</Button>
                      <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-red-900/50 dark:hover:bg-red-900/20" onClick={() => handleInviteAction(inv.project_id, 'decline')}>Decline</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
