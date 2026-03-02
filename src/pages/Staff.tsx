// Implementation of capacities per tab and overflow indicator
import React from 'react';

const capacities = {
  daily: 40,
  weekly: 40,
  monthly: 80,
  yearly: 100
};

const Staff = ({ tab, entries }) => {
  const dailyEntries = entries.filter(entry => entry.timeframe === 'daily');
  const overflow = dailyEntries.length > capacities.daily;

  return (
    <div>
      <h1>Staff Management</h1>
      {/* Daily Capacities */}
      {tab === 'daily' && (
        <div>
          {dailyEntries.slice(0, capacities.daily).map(entry => <div key={entry.id}>{entry.name}</div>)}
          {overflow && <div>+{dailyEntries.length - capacities.daily} more today</div>}
        </div>
      )}
      {/* Other tabs implementation */}
    </div>
  );
};

export default Staff;