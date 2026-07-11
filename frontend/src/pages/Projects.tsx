import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Search, Plus, FolderKanban, MoreVertical } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { CreateProjectModal } from '../components/projects/CreateProjectModal';
import { EditProjectModal } from '../components/projects/EditProjectModal';
import { useAuthStore } from '../store/authStore';

export const Projects: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<any | null>(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await api.get('/projects');
      return response.data.data;
    },
  });

  const filteredProjects = projects.filter((p: any) => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Projects</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Manage your workspaces and team projects.
          </p>
        </div>
        <Button className="flex items-center space-x-2" onClick={() => setIsModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </Button>
      </div>
      
      <CreateProjectModal open={isModalOpen} onOpenChange={setIsModalOpen} />
      <EditProjectModal 
        open={!!editingProject} 
        onOpenChange={(open) => !open && setEditingProject(null)} 
        project={editingProject} 
      />

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="text"
            placeholder="Search projects..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <svg className="animate-spin h-8 w-8 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProjects.map((project: any) => (
            <Card 
              key={project.id} 
              className="cursor-pointer hover:border-emerald-500 transition-colors group relative"
              onClick={() => navigate(`/projects/${project.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="h-12 w-12 rounded-lg bg-emerald-50 flex items-center justify-center dark:bg-emerald-900/20">
                    <FolderKanban className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingProject(project);
                    }}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity p-1 z-10 relative"
                  >
                    <MoreVertical className="h-5 w-5" />
                  </button>
                </div>
                <CardTitle className="mt-4 flex items-center gap-2">
                  {project.name}
                  {project.user_id !== user?.id && (
                    <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                      Shared
                    </span>
                  )}
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {project.description || 'No description provided.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <span className={`px-2.5 py-0.5 rounded-full font-medium ${
                    project.status === 'active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}>
                    {project.status}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {new Date(project.created_at).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {filteredProjects.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-500">
              No projects found. Create a new one to get started!
            </div>
          )}
        </div>
      )}
    </div>
  );
};
