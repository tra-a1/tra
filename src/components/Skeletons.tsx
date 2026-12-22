import React from 'react';

export const VideoCardSkeleton: React.FC = () => (
  <div className="flex flex-col gap-3">
    <div className="w-full aspect-video rounded-xl skeleton" />
    <div className="flex gap-3">
      <div className="w-9 h-9 rounded-full shrink-0 skeleton" />
      <div className="flex-1 space-y-2 py-0.5">
        <div className="h-4 rounded w-11/12 skeleton" />
        <div className="h-3.5 rounded w-3/4 skeleton" />
        <div className="h-3 rounded w-1/2 skeleton" />
      </div>
    </div>
  </div>
);

export const VideoGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-x-4 gap-y-8">
    {Array.from({ length: count }).map((_, i) => (
      <VideoCardSkeleton key={i} />
    ))}
  </div>
);

export const WatchSkeleton: React.FC = () => (
  <div className="max-w-[1680px] mx-auto px-0 md:px-6 py-0 md:py-5 grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_402px] gap-6">
    <div>
      <div className="w-full aspect-video md:rounded-xl skeleton" />
      <div className="px-4 md:px-0 mt-4 space-y-3">
        <div className="h-6 rounded w-4/5 skeleton" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full skeleton" />
            <div className="space-y-1.5">
              <div className="h-4 w-32 rounded skeleton" />
              <div className="h-3 w-20 rounded skeleton" />
            </div>
          </div>
          <div className="h-9 w-48 rounded-full skeleton" />
        </div>
        <div className="h-24 rounded-xl skeleton" />
      </div>
    </div>
    <div className="px-4 md:px-0 space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-2.5">
          <div className="w-40 aspect-video rounded-lg shrink-0 skeleton" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3.5 rounded w-full skeleton" />
            <div className="h-3 rounded w-2/3 skeleton" />
            <div className="h-3 rounded w-1/2 skeleton" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
