import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DndContext, DragOverlay, closestCorners, KeyboardSensor, PointerSensor, useSensor, useSensors, useDroppable, useDraggable } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Button } from '../components/ui/Button';
import { Plus, ListTodo, Columns } from 'lucide-react';
import api from '../services/api';
import { cn } from '../utils/cn';
import { CreateTaskModal } from '../components/tasks/CreateTaskModal';
import { EditTaskModal } from '../components/tasks/EditTaskModal';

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
  const queryClient = useQueryClient();
  const [activeTask, setActiveTask] = useState<any>(null);
  
  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');

  const [columns, setColumns] = useState(['To Do', 'In Progress', 'Completed']);

  const { data: project, isLoading: isProjectLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const response = await api.get(`/projects/${id}`);
      return response.data.data;
    },
  });

  const { data: tasks = [], isLoading: isTasksLoading } = useQuery({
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

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{project?.name}</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {project?.description}
          </p>
        </div>
        <div className="flex items-center space-x-3 mt-4 sm:mt-0">
          <Button 
            variant="outline" 
            className="flex items-center space-x-2"
            onClick={() => setViewMode(viewMode === 'kanban' ? 'list' : 'kanban')}
          >
            {viewMode === 'kanban' ? <ListTodo className="h-4 w-4" /> : <Columns className="h-4 w-4" />}
            <span>{viewMode === 'kanban' ? 'List View' : 'Board View'}</span>
          </Button>
          <Button className="flex items-center space-x-2" onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>New Task</span>
          </Button>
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
              const columnTasks = tasks.filter((t: any) => 
                (t.status === column) || 
                (column === 'To Do' && t.status === 'todo') || 
                (column === 'In Progress' && t.status === 'in-progress') || 
                (column === 'Completed' && t.status === 'completed')
              );

              return <DroppableColumn key={column} column={column} tasks={columnTasks} onTaskClick={setEditingTask} />;
            })}

            <DragOverlay>
              {activeTask ? (
                <div className="bg-white dark:bg-slate-800 p-4 rounded-md shadow-xl border-2 border-emerald-500 cursor-grabbing rotate-2 opacity-90 scale-105">
                  <h4 className="font-medium text-slate-900 dark:text-white mb-1">{activeTask.title}</h4>
                  {activeTask.priority && (
                    <span className={cn(
                      "text-xs font-medium px-2 py-0.5 rounded-full",
                      activeTask.priority === 'high' ? 'bg-red-100 text-red-700' :
                      activeTask.priority === 'medium' ? 'bg-orange-100 text-orange-700' :
                      'bg-emerald-100 text-emerald-700'
                    )}>
                      {activeTask.priority}
                    </span>
                  )}
                </div>
              ) : null}
            </DragOverlay>

          </DndContext>
          
          <button 
            onClick={() => {
              const name = prompt('Column Name:');
              if (name && !columns.includes(name)) setColumns([...columns, name]);
            }}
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
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Created At</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
              {tasks.map((task: any) => (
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
                    {new Date(task.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No tasks found. Create one to get started!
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
        />
      )}
      
      {id && (
        <EditTaskModal
          open={!!editingTask}
          onOpenChange={(open) => !open && setEditingTask(null)}
          task={editingTask}
          projectId={id}
        />
      )}
    </div>
  );
};
