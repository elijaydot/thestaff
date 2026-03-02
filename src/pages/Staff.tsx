import React from 'react';
import { useGratitude } from '@/contexts/GratitudeContext';

const Staff = () => {
  const { entries } = useGratitude();

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold text-foreground mb-4">The Staff</h1>
      <p className="text-muted-foreground">You have {entries.length} total entries.</p>
    </div>
  );
};

export default Staff;