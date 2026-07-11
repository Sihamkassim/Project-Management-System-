import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DndContext, DragOverlay, closestCorners, KeyboardSensor, PointerSensor, useSensor, useSensors, useDroppable, useDraggable } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Plus, ListTodo, Columns, Settings, Search, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { cn } from '../utils/cn';
import { CreateTaskModal } from '../components/tasks/CreateTaskModal';
import { EditTaskModal } from '../components/tasks/EditTaskModal';
import { EditProjectModal } from '../components/projects/EditProjectModal';
import { AddColumnModal } from '../components/projects/AddColumnModal';

// Small wrapper for draggable task
const DraggableTask = ({ task, onClick }: { task: any, onClick: () => void }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...listeners} 
      {...attributes}
      onClick={onClick}
      className={cn(
        "bg-white dark:bg-slate-800 p-4 rounded-md shadow-sm border border-slate-200 dark:border-slate-700 cursor-grab hover:border-emerald-400 dark:hover:border-emerald-500 transition-colors",
        isDragging && "opacity-50 border-emerald-500 z-50 ring-2 ring-emerald-500/20"
      )}
    >
      <h4 className="font-medium text-slate-900 dark:text-white mb-1">{task.title}</h4>
      <div className="flex justify-between items-center mt-3">
        {task.priority && (
          <span className={cn(
            "text-xs font-medium px-2 py-0.5 rounded-full",
            task.priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
            task.priority === 'medium' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
          )}>
            {task.priority}
          </span>
        )}
        {task.assignee_name && (
          <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800/50 pr-2 pl-1 py-1 rounded-full border border-slate-200 dark:border-slate-700" title={`Assigned to ${task.assignee_name}`}>
            <div className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
              {task.assignee_name.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 max-w-[80px] truncate">
              {task.assignee_name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// Small wrapper for droppable column
const DroppableColumn = ({ column, tasks, onTaskClick }: { column: string, tasks: any[], onTaskClick: (task: any) => void }) => {
  const { isOver, setNodeRef } = useDroppable({
    id: column,
  });

  return (
    <div className="w-80 shrink-0 bg-slate-100 dark:bg-slate-900 rounded-lg p-4 flex flex-col h-full max-h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-700 dark:text-slate-300">{column}</h3>
        <span className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>
      
      <div 
        ref={setNodeRef}
        className={cn(
          "flex-1 overflow-y-auto space-y-3 min-h-[200px] p-1 rounded-md transition-colors",
          isOver ? "bg-emerald-50 dark:bg-emerald-900/10 ring-2 ring-emerald-500/20" : ""
        )}
      >
        {tasks.map((task: any) => (
          <DraggableTask key={task.id} task={task} onClick={() => onTaskClick(task)} />
        ))}
        {tasks.length === 0 && (
          <div className="h-20 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-md flex items-center justify-center text-sm text-slate-400">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
};

export const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTask, setActiveTask] = useState<any>(null);
  
  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isAddColumnModalOpen, setIsAddColumnModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');

  const [columns, setColumns] = useState(['To Do', 'In Progress', 'Completed']);

  const { data: project, isLoading: isProjectLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      try {
        const response = await api.get(`/projects/${id}`);
        return response.data.data;
      } catch (error: any) {
        if (error.response?.status === 404) {
          navigate('/projects');
        }
        throw error;
      }
    },
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', id],
    queryFn: async () => {
      const response = await api.get(`/projects/${id}/tasks`);
      return response.data.data;
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, status }: { taskId: string; status: string }) => {
      const response = await api.put(`/tasks/${taskId}`, { status });
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', id] });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: any) => {
    const task = event.active.data.current?.task;
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: any) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    // Moving tasks between columns
    const overStatus = over.id; // column name
    const activeTaskData = active.data.current?.task;

    if (activeTaskData && activeTaskData.status !== overStatus && columns.includes(overStatus)) {
      updateTaskMutation.mutate({ taskId: active.id, status: overStatus });
    }
  };

  if (isProjectLoading) return <div className="p-8 text-center text-slate-500">Loading project...</div>;
  if (!project) return null;

  // Filter tasks based on search query
  const filteredTasks = tasks.filter((t: any) => 
    t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center space-x-2 text-sm text-slate-500 dark:text-slate-400 -mb-2">
        <Link to="/projects" className="flex items-center hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Projects
        </Link>
      </div>

      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center space-y-4 xl:space-y-0">
        <div className="flex items-center space-x-3">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center">
              {project?.name}
              <button 
                onClick={() => setIsProjectModalOpen(true)}
                className="ml-3 text-slate-400 hover:text-emerald-500 transition-colors"
                title="Project Settings"
              >
                <Settings className="h-5 w-5" />
              </button>
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {project?.description}
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3 w-full xl:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Search tasks..."
              className="pl-9 h-10 w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              className="flex items-center space-x-2"
              onClick={() => setViewMode(viewMode === 'kanban' ? 'list' : 'kanban')}
            >
              {viewMode === 'kanban' ? <ListTodo className="h-4 w-4" /> : <Columns className="h-4 w-4" />}
              <span className="hidden sm:inline">{viewMode === 'kanban' ? 'List View' : 'Board View'}</span>
            </Button>
            <Button className="flex items-center space-x-2" onClick={() => setIsCreateModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Task</span>
            </Button>
          </div>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <div className="flex-1 flex space-x-6 overflow-x-auto pb-4 custom-scrollbar">
          <DndContext 
            sensors={sensors} 
            collisionDetection={closestCorners} 
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            {columns.map(column => {
              const columnTasks = filteredTasks.filter((t: any) => 
                (t.status === column) || 
                (column === 'To Do' && t.status === 'todo') || 
                (column === 'In Progress' && t.status === 'in-progress') || 
                (column === 'Completed' && t.status === 'completed')
              );

              return <DroppableColumn key={column} column={column} tasks={columnTasks} onTaskClick={setEditingTask} />;
            })}

            <DragOverlay>
              {activeTask ? (
                <div className="bg-white dark:bg-slate-800 p-4 rounded-md shadow-xl border-2 border-emerald-500 cursor-grabbing rotate-2 opacity-90 scale-105 w-80">
                  <h4 className="font-medium text-slate-900 dark:text-white mb-1">{activeTask.title}</h4>
                  <div className="flex justify-between items-center mt-3">
                    {activeTask.priority && (
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        activeTask.priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                        activeTask.priority === 'medium' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                      )}>
                        {activeTask.priority}
                      </span>
                    )}
                    {activeTask.assignee_name && (
                      <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800/50 pr-2 pl-1 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                        <div className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          {activeTask.assignee_name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400 max-w-[80px] truncate">
                          {activeTask.assignee_name}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </DragOverlay>

          </DndContext>
          
          <button 
            onClick={() => setIsAddColumnModalOpen(true)}
            className="w-80 shrink-0 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg flex items-center justify-center transition-colors text-slate-500 h-[calc(100vh-16rem)]"
          >
            <div className="flex items-center space-x-2">
              <Plus className="h-5 w-5" />
              <span className="font-medium">Add Column</span>
            </div>
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Priority</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Assignee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Created At</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
              {filteredTasks.map((task: any) => (
                <tr key={task.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors" onClick={() => setEditingTask(task)}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 dark:text-white">{task.title}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">{task.status}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={cn(
                      "text-xs font-medium px-2 py-0.5 rounded-full",
                      task.priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      task.priority === 'medium' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    )}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                    {task.assignee_name ? (
                      <div className="flex items-center space-x-2">
                        <div className="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-medium text-slate-600 dark:text-slate-300">
                          {task.assignee_name.charAt(0).toUpperCase()}
                        </div>
                        <span>{task.assignee_name}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                    {new Date(task.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {filteredTasks.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No tasks found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {id && (
        <CreateTaskModal 
          open={isCreateModalOpen} 
          onOpenChange={setIsCreateModalOpen} 
          projectId={id} 
          projectOwnerId={project?.user_id}
        />
      )}
      
      {id && (
        <EditTaskModal
          open={!!editingTask}
          onOpenChange={(open) => !open && setEditingTask(null)}
          task={editingTask}
          projectId={id}
          projectOwnerId={project?.user_id}
        />
      )}

      <EditProjectModal
        open={isProjectModalOpen}
        onOpenChange={setIsProjectModalOpen}
        project={project}
      />
      
      <AddColumnModal
        open={isAddColumnModalOpen}
        onOpenChange={setIsAddColumnModalOpen}
        onAddColumn={(name) => {
          if (!columns.includes(name)) {
            setColumns([...columns, name]);
          }
        }}
      />
    </div>
  );
};
