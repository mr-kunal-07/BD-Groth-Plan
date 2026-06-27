import { useState } from "react";
import { Check, ChevronDown, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CATEGORIES, SEVERITIES, type Severity } from "@/lib/constants";
import { SeverityChip } from "@/components/badges";
import { cn } from "@/lib/utils";

export type ChallengeDraft = {
  id: string;
  category: string;
  title: string;
  severity: Severity | "";
  description: string;
  saved: boolean;
};

export function ChallengeCard({
  value,
  onChange,
  onDelete,
  index,
}: {
  value: ChallengeDraft;
  onChange: (next: ChallengeDraft) => void;
  onDelete: () => void;
  index: number;
}) {
  const [expanded, setExpanded] = useState(!value.saved);
  const [catOpen, setCatOpen] = useState(false);

  const valid =
    value.category && value.title.trim() && value.severity && value.description.trim().length > 5;

  const save = () => {
    if (!valid) return;
    onChange({ ...value, saved: true });
    setExpanded(false);
  };

  if (value.saved && !expanded) {
    return (
      <div className="group rounded-xl border bg-card shadow-card transition-all hover:shadow-elevated">
        <div className="flex items-center justify-between gap-3 p-4">
          <button
            onClick={() => setExpanded(true)}
            className="flex flex-1 items-center gap-3 text-left"
          >
            <div className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Check className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="truncate">{value.category}</span>
                <span>•</span>
                <SeverityChip value={value.severity as Severity} />
              </div>
              <div className="mt-0.5 truncate font-medium">{value.title}</div>
            </div>
          </button>
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button size="icon" variant="ghost" onClick={() => setExpanded(true)}>
              <Pencil className="size-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={onDelete}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => setExpanded(true)}>
              <ChevronDown className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-5 shadow-card animate-in fade-in slide-in-from-top-2">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground">
          Challenge #{index + 1}
        </h3>
        <Button size="icon" variant="ghost" onClick={onDelete} aria-label="Delete">
          <Trash2 className="size-4 text-destructive" />
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Business Category</Label>
          <Popover open={catOpen} onOpenChange={setCatOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                className="w-full justify-between font-normal"
              >
                {value.category || "Select category"}
                <ChevronDown className="size-4 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder="Search category..." />
                <CommandList>
                  <CommandEmpty>No category.</CommandEmpty>
                  <CommandGroup>
                    {CATEGORIES.map((c) => (
                      <CommandItem
                        key={c}
                        value={c}
                        onSelect={() => {
                          onChange({ ...value, category: c });
                          setCatOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 size-4",
                            value.category === c ? "opacity-100" : "opacity-0",
                          )}
                        />
                        {c}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-1.5">
          <Label>Problem Title</Label>
          <Input
            placeholder="e.g. Low conversion rate on landing page"
            value={value.title}
            onChange={(e) => onChange({ ...value, title: e.target.value })}
          />
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        <Label>Severity</Label>
        <div className="flex flex-wrap gap-2">
          {SEVERITIES.map((s) => {
            const active = value.severity === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => onChange({ ...value, severity: s })}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-all",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-glow"
                    : "border-border bg-background hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 space-y-1.5">
        <Label>Detailed Description</Label>
        <Textarea
          rows={4}
          placeholder="Describe the challenge in detail..."
          value={value.description}
          onChange={(e) => onChange({ ...value, description: e.target.value })}
        />
      </div>

      <div className="mt-5 flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onDelete}>
          Cancel
        </Button>
        <Button onClick={save} disabled={!valid}>
          <Check className="mr-1 size-4" />
          Save Problem
        </Button>
      </div>
    </div>
  );
}
