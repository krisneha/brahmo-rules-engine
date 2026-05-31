"use client";

import type { User } from "@/lib/types";

interface Props {
  users: User[];
  selectedId: string;
  onChange: (userId: string) => void;
}

export function UserSelector({ users, selectedId, onChange }: Props) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium text-slate-600">User</span>
      <select
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} — {u.role}, L{u.ceiling_level}, {u.department}
          </option>
        ))}
      </select>
    </label>
  );
}
