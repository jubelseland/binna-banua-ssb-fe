"use client";

import * as React from "react";
import { format } from "date-fns";
import { id as dateFnsId } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { id } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { todayIsoDate } from "@/lib/api/injuries/injuries.catalog";

function isoToDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function dateToIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function DatePicker({ value, onChange, placeholder = "Pilih tanggal", className }: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [timeZone, setTimeZone] = React.useState<string>();
  const selected = isoToDate(value || todayIsoDate());

  React.useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-empty={!value}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "flex h-10 w-full min-w-0 shrink justify-start rounded-xl px-3 text-left text-xs font-normal",
            "data-[empty=true]:text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-slate-400" />
          <span className="truncate">
            {selected ? format(selected, "PPP", { locale: dateFnsId }) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] border-0 p-0 shadow-md"
        align="start"
        side="bottom"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <Calendar
          mode="single"
          locale={id}
          timeZone={timeZone}
          captionLayout="dropdown"
          selected={selected}
          className="w-full"
          classNames={{
            root: "w-full",
            months: "w-full",
            month: "w-full",
          }}
          onSelect={(date) => {
            if (!date) return;
            onChange(dateToIso(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
