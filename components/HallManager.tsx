"use client";

import { useState } from "react";
import type { Hall } from "@/lib/types";
import { useTimetable } from "@/lib/store";
import { Button, TextInput } from "./ui";

/**
 * Edit the venue master list and per-hall capacity.
 * NOTE: capacity is not yet consumed anywhere — it's reserved for the parked
 * hall-overflow clash check (blocked on confirming the venue "number" meaning).
 */
export function HallManager({ halls }: { halls: Hall[] }) {
  const { addHall, updateHall, removeHall } = useTimetable();
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState("100");

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-zinc-500">
        Capacity is stored for a future hall-overflow check; it isn&apos;t used yet.
      </p>
      <ul className="flex flex-col gap-1.5">
        {halls.map((hall) => (
          <li key={hall.id} className="flex items-center gap-2">
            <TextInput
              value={hall.name}
              onChange={(e) => updateHall(hall.id, { name: e.target.value })}
              className="flex-1"
              aria-label={`Name of ${hall.name}`}
            />
            <TextInput
              value={String(hall.capacity)}
              onChange={(e) =>
                updateHall(hall.id, { capacity: Number(e.target.value) || 0 })
              }
              inputMode="numeric"
              className="w-20"
              aria-label={`Capacity of ${hall.name}`}
            />
            <Button
              variant="danger"
              onClick={() => removeHall(hall.id)}
              aria-label={`Remove ${hall.name}`}
            >
              ✕
            </Button>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-700">
        <TextInput
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New hall, e.g. FPAS 201 LH"
          className="flex-1"
          aria-label="New hall name"
        />
        <TextInput
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          inputMode="numeric"
          className="w-20"
          aria-label="New hall capacity"
        />
        <Button
          variant="primary"
          disabled={name.trim() === ""}
          onClick={() => {
            addHall(name.trim(), Number(capacity) || 0);
            setName("");
            setCapacity("100");
          }}
        >
          Add hall
        </Button>
      </div>
    </div>
  );
}
