"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { usePOS } from "@/store/pos-store";
import { toast } from "sonner";

export function HoldDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [label, setLabel] = useState("");
  const hold = usePOS((s) => s.hold);

  function doHold() {
    hold(label || undefined);
    toast.success("Order held");
    setLabel("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hold current order</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>Label (optional — customer name)</Label>
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Walk-in blue uniform"
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={doHold}>Hold Order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
