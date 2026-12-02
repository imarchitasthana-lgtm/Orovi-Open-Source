"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { deleteCategory } from "@/lib/api/privacy";
import legal from "@/content/legal.json";
import { toast } from "@/components/ui/toast-helpers";

import { SettingsCard } from "../../components/settings-card";

type DeleteTarget = {
  id: string;
  title: string;
  description: string;
  destructive: boolean;
};

const deleteTargets: DeleteTarget[] = [
  {
    id: "memories",
    title: "Delete all AI memories",
    description:
      "Saved AI memories will be deleted. Conversation history and provider copies are separate.",
    destructive: true,
  },
  {
    id: "journal",
    title: "Delete all journal entries",
    description:
      "Journal entries in this workspace will be deleted. Export anything you want to keep first.",
    destructive: true,
  },
  {
    id: "conversations",
    title: "Delete all AI conversations",
    description:
      "Saved conversations in this workspace will be deleted. Provider retention is separate.",
    destructive: true,
  },
  {
    id: "tasks",
    title: "Delete all tasks",
    description: "Tasks and subtasks in this workspace will be deleted. This cannot be undone.",
    destructive: true,
  },
];

/**
 * Delete Data section.
 *
 * Provides clear, confirmed paths to remove data. Each destructive
 * action opens a confirmation dialog that explains consequences.
 */
export function DeleteDataSection() {
  const [confirming, setConfirming] = useState<DeleteTarget | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const queryClient = useQueryClient();

  const handleDelete = async () => {
    if (!confirming || confirmText !== "DELETE" || deleting) return;
    setDeleting(true);
    try {
      await deleteCategory(confirming.id);
      toast.success(`${confirming.title} completed`, {
        description:
          "Selected workspace records were deleted. Account and provider records are separate.",
      });
      setConfirming(null);
      setConfirmText("");
    } catch {
      toast.error("Deletion could not be confirmed", {
        description:
          "Some records may have been removed. Review remaining data and retry or contact support.",
      });
    } finally {
      setDeleting(false);
      void queryClient.invalidateQueries();
    }
  };

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Delete data"
        description="Delete supported workspace categories. Export first; account closure and backup retention are separate."
      >
        <ul className="divide-y divide-border">
          {deleteTargets.map((target) => (
            <li
              key={target.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{target.title}</p>
                <p className="text-xs text-muted-foreground">{target.description}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={deleting}
                onClick={() => {
                  setConfirmText("");
                  setConfirming(target);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Delete
              </Button>
            </li>
          ))}
        </ul>
      </SettingsCard>

      <SettingsCard
        title="Request account deletion"
        description="To delete your account, message Orovi at orovilife@gmail.com. We will verify your request and confirm when deletion is complete."
      >
        <a
          className="text-sm underline underline-offset-4"
          href={`mailto:${legal.contactEmail}?subject=Orovi%20account%20closure%20request`}
        >
          Message Orovi to delete my account
        </a>
        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          Send from your account email. Do not include your password. Orovi will need to verify
          identity and confirm closure after processing. See the{" "}
          <a className="underline" href="/account-deletion-policy">
            Account Deletion Policy
          </a>
          .
        </p>
      </SettingsCard>
      <Dialog
        open={!!confirming}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setConfirming(null);
            setConfirmText("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Are you sure?</DialogTitle>
            <DialogDescription>
              {confirming ? (
                <>
                  <span className="block text-foreground">{confirming.title}</span>
                  <span className="mt-2 block">{confirming.description}</span>
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label htmlFor="delete-confirm" className="text-sm font-medium text-foreground">
              Type <span className="font-semibold">DELETE</span> to confirm
            </label>
            <Input
              id="delete-confirm"
              disabled={deleting}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={deleting} onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={confirmText !== "DELETE" || deleting}
            >
              {deleting ? "Deleting…" : "Delete workspace data"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
