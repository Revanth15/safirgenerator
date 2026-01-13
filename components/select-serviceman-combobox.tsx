"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Label } from "@/components/ui/label"
import { User } from "@/lib/interfaces"

interface ServicemanComboboxProps {
  users: User[]
  value?: string
  onChange: (servicemanId: string) => void
}

export function ServicemanCombobox({
  users,
  value,
  onChange,
}: ServicemanComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")

  const selectedServiceman = users.find((u) => u.id === value)

  const filteredUsers = users.filter((u) => {
    const searchableText = `${u.name} ${u.rank} ${u.nric} ${u.pes}`.toLowerCase();
    
    const searchWords = search.toLowerCase().trim().split(/\s+/);
    
    return searchWords.every((word) => searchableText.includes(word));
  });

  return (
    <div className="space-y-2">
      <Label>
        Serviceman Involved
        <span className="ml-0.5 text-red-500">*</span>
      </Label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {selectedServiceman
              ? `${selectedServiceman.rank} ${selectedServiceman.name}`
              : "Select serviceman..."}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-[400px] p-0">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search by rank, NRIC, name or PES..."
              value={search}
              onValueChange={setSearch}
              className="h-9"
            />
            <CommandList>
              <CommandEmpty>No serviceman found.</CommandEmpty>
              <CommandGroup>
                {filteredUsers.map((user) => (
                  <CommandItem
                    key={user.id}
                    value={user.id}
                    onSelect={() => {
                      onChange(user.id)
                      setOpen(false)
                    }}
                  >
                    {user.nric}, {user.rank} {user.name}, {user.pes}
                    <Check
                      className={cn(
                        "ml-auto",
                        value === user.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
