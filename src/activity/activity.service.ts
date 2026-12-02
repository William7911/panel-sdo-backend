import { Injectable } from '@nestjs/common';
import { loadJsonStore, saveJsonStore } from '../common/json-store.js';

export type ActivityType = 'auth' | 'customer' | 'user';

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  message: string;
  actor: string;
  at: string;
}

interface ActivityStoreState {
  entries: ActivityEntry[];
  sequence: number;
}

/**
 * Activity feed used by the dashboard overview, persisted to disk outside tests.
 */
@Injectable()
export class ActivityService {
  private readonly state = loadJsonStore<ActivityStoreState>(
    'activity.json',
    () => ({ entries: [], sequence: 0 }),
  );

  record(type: ActivityType, message: string, actor: string): ActivityEntry {
    const entry: ActivityEntry = {
      id: `act_${++this.state.sequence}`,
      type,
      message,
      actor,
      at: new Date().toISOString(),
    };
    this.state.entries.unshift(entry);
    if (this.state.entries.length > 50) this.state.entries.pop();
    saveJsonStore('activity.json', this.state);
    return entry;
  }

  list(limit = 8): ActivityEntry[] {
    return this.state.entries.slice(0, limit);
  }
}
