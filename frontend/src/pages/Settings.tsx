import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import { User, Moon, Sun, Edit2, Check, X } from 'lucide-react';
import api from '../services/api';

const profileSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  full_name: z.string().optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

export const Settings: React.FC = () => {
  const { user, login } = useAuthStore();
  const [isDark, setIsDark] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user?.username || '',
      email: user?.email || '',
      full_name: user?.full_name || '',
    }
  });

  useEffect(() => {
    if (user) {
      reset({
        username: user.username,
        email: user.email,
        full_name: user.full_name || '',
      });
    }
  }, [user, reset]);

  useEffect(() => {
    if (document.documentElement.classList.contains('dark')) {
      setIsDark(true);
    }
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileForm) => {
      const response = await api.put('/auth/me', data);
      return response.data;
    },
    onSuccess: (data) => {
      // Update local auth store
      const token = localStorage.getItem('token');
      if (token) {
        login(data.user, token);
      }
      queryClient.invalidateQueries({ queryKey: ['me'] });
      setIsEditing(false);
      setApiError(null);
    },
    onError: (err: any) => {
      setApiError(err.response?.data?.error || 'Failed to update profile');
    }
  });

  const onSubmit = (data: ProfileForm) => {
    setApiError(null);
    updateProfileMutation.mutate(data);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Manage your account preferences and application settings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <User className="w-5 h-5" />
                <span>Profile Information</span>
              </CardTitle>
              <CardDescription className="mt-1">Your personal account details</CardDescription>
            </div>
            {!isEditing && (
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
          </CardHeader>
          <CardContent className="pt-4">
            {isEditing ? (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {apiError && (
                  <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200">
                    {apiError}
                  </div>
                )}
                <Input
                  label="Full Name"
                  {...register('full_name')}
                  error={errors.full_name?.message}
                />
                <Input
                  label="Username"
                  {...register('username')}
                  error={errors.username?.message}
                />
                <Input
                  label="Email Address"
                  type="email"
                  {...register('email')}
                  error={errors.email?.message}
                />
                <div className="flex justify-end space-x-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false);
                      setApiError(null);
                      if (user) {
                        reset({
                          username: user.username,
                          email: user.email,
                          full_name: user.full_name || '',
                        });
                      }
                    }}
                    disabled={updateProfileMutation.isPending}
                  >
                    <X className="w-4 h-4 mr-1" /> Cancel
                  </Button>
                  <Button type="submit" isLoading={updateProfileMutation.isPending}>
                    <Check className="w-4 h-4 mr-1" /> Save
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-500 dark:text-slate-400">Full Name</label>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">{user?.full_name || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-500 dark:text-slate-400">Username</label>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">@{user?.username}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-500 dark:text-slate-400">Email Address</label>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">{user?.email}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              <span>Appearance</span>
            </CardTitle>
            <CardDescription>Customize how the application looks to you</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Theme</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Toggle between light and dark mode</p>
              </div>
              <Button onClick={toggleTheme} variant="outline">
                {isDark ? 'Switch to Light' : 'Switch to Dark'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
