import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { FolderKanban, CheckCircle2, Clock, Users } from 'lucide-react';
import api from '../services/api';
import { cn } from '../utils/cn';

export const Dashboard: React.FC = () => {
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get('/projects');
      return response.data.data;
    },
  });

  const activeProjects = projects.filter((p: any) => p.status === 'active');
  const completedProjects = projects.filter((p: any) => p.status === 'completed');

  const stats = [
    { title: 'Total Projects', value: projects.length, icon: FolderKanban, color: 'text-blue-500' },
    { title: 'Active Projects', value: activeProjects.length, icon: Clock, color: 'text-emerald-500' },
    { title: 'Completed Projects', value: completedProjects.length, icon: CheckCircle2, color: 'text-violet-500' },
    { title: 'Team Members', value: '1', icon: Users, color: 'text-orange-500' }, // Hardcoded for now until users API is built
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
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{project.name}</p>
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
      </div>
    </div>
  );
};
