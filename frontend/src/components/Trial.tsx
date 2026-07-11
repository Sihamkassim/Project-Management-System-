import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTrialStore } from '../store/useTrialStore';

export const Trial = () => {
  const count = useTrialStore((state) => state.count);
  const increment = useTrialStore((state) => state.increment);
  const decrement = useTrialStore((state) => state.decrement);

  return (
    <div className="p-8 m-4 bg-secondary-50 rounded-xl shadow-medium border border-secondary-200">
      <h2 className="text-2xl font-bold text-secondary-800 mb-4 font-sans">
        Tailwind, Zustand & Radix UI Trial
      </h2>
      
      <div className="flex flex-col items-center justify-center space-y-6">
        <div className="flex flex-col items-center gap-2">
          <p className="text-lg text-secondary-600">
            Zustand State Count: <span className="font-bold text-primary-600 text-xl">{count}</span>
          </p>
          <div className="flex space-x-4">
            <button
              onClick={decrement}
              className="px-4 py-2 bg-danger-500 text-white rounded-lg hover:bg-danger-600 transition-colors shadow-sm"
            >
              Decrement
            </button>
            <button
              onClick={increment}
              className="px-4 py-2 bg-success-500 text-white rounded-lg hover:bg-success-600 transition-colors shadow-sm"
            >
              Increment
            </button>
          </div>
        </div>

        <Dialog.Root>
          <Dialog.Trigger asChild>
            <button className="px-6 py-2 bg-primary-600 text-white font-medium rounded-lg shadow-md hover:bg-primary-700 transition-all">
              Open Radix UI Dialog
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in z-40" />
            <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white p-6 rounded-xl shadow-hard w-[90vw] max-w-md animate-scale-in z-50">
              <Dialog.Title className="text-xl font-bold text-secondary-900 mb-2">
                Radix UI Dialog Works!
              </Dialog.Title>
              <Dialog.Description className="text-secondary-600 mb-6">
                This beautiful modal is powered by Radix UI primitives and styled heavily with Tailwind CSS. It handles all accessibility requirements automatically.
              </Dialog.Description>
              <div className="flex justify-end">
                <Dialog.Close asChild>
                  <button className="px-4 py-2 bg-secondary-100 text-secondary-800 font-medium rounded-md hover:bg-secondary-200 transition-colors">
                    Awesome, close it
                  </button>
                </Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      <div className="mt-6 p-4 bg-white rounded shadow-sm border border-secondary-100">
        <p className="text-sm text-secondary-500 text-center">
          If you can interact with the counter and open the modal popup smoothly, then Tailwind CSS, Zustand, and Radix UI are all flawlessly integrated!
        </p>
      </div>
    </div>
  );
};
