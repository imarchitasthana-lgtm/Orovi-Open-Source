"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getPersonalAI,
  savePersonalAI,
  removePersonalAI,
  testPersonalAI,
  type PersonalAI,
  type PersonalAIInput,
} from "@/lib/api/personal-ai";
import { SettingsCard } from "../components/settings-card";

export function PersonalKeySettings({ onChanged }: { onChanged: () => void }) {
  const query = useQuery({
    queryKey: ["personal-ai"],
    queryFn: ({ signal }) => getPersonalAI(signal),
    retry: false,
  });
  return (
    <SettingsCard
      title="Bring your own API key"
      description="Choose the AI provider and model you pay for."
    >
      {query.isLoading ? (
        <p role="status">Checking key settings…</p>
      ) : query.error ? (
        <p role="alert">
          Couldn't load key settings. <Button onClick={() => query.refetch()}>Retry</Button>
        </p>
      ) : query.data ? (
        <PersonalKeyForm key={query.data.revision} saved={query.data} onChanged={onChanged} />
      ) : null}
    </SettingsCard>
  );
}
function PersonalKeyForm({ saved, onChanged }: { saved: PersonalAI; onChanged: () => void }) {
  const [provider, setProvider] = useState<PersonalAIInput["provider"]>(
    saved.provider ?? "openrouter",
  );
  const [model, setModel] = useState(saved.model ?? "");
  const [key, setKey] = useState("");
  const [enabled, setEnabled] = useState(saved.configured ? saved.enabled : true);
  const [tokens, setTokens] = useState(saved.max_tokens);
  const [notice, setNotice] = useState("");
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (action: "save" | "test" | "remove") => {
      if (action === "test") return testPersonalAI();
      if (action === "remove") return removePersonalAI(saved.revision);
      return savePersonalAI({
        provider,
        model: model.trim(),
        ...(key ? { api_key: key } : {}),
        enabled,
        max_tokens: tokens,
        revision: saved.revision,
      });
    },
    onSuccess: (value, action) => {
      setKey("");
      setNotice(
        action === "test"
          ? "Connection verified."
          : action === "remove"
            ? "Key removed."
            : "Settings saved. Test the connection when you're ready.",
      );
      // Refresh all provider/model indicators without caching the submitted key.
      client.setQueryData(["personal-ai"], value);
      void client.invalidateQueries({ queryKey: ["ai"] });
      onChanged();
    },
  });
  const dirty =
    Boolean(key) ||
    provider !== saved.provider ||
    model !== saved.model ||
    tokens !== saved.max_tokens ||
    enabled !== saved.enabled;
  return (
    <div className="space-y-4 py-3">
      <p className="text-sm text-muted-foreground">
        Your key is encrypted on Orovi's server. Your prompts and allowed context go to this
        provider. Its data and training policies apply. Provider charges and limits apply to your
        account; set a spending limit with your provider.
      </p>
      {!saved.available && (
        <p role="status">
          Personal keys are unavailable until the server's secure key storage is configured and AI
          is enabled.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="key-provider">Provider</Label>
          <select
            id="key-provider"
            className="h-10 w-full rounded-md border bg-background px-3"
            value={provider}
            disabled={mutation.isPending}
            onChange={(e) => {
              setKey("");
              setNotice("");
              setProvider(e.target.value as PersonalAIInput["provider"]);
            }}
          >
            <option value="openrouter">OpenRouter</option>
            <option value="nvidia">NVIDIA</option>
            <option value="groq">Groq</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="key-model">Model identifier</Label>
          <Input
            id="key-model"
            value={model}
            maxLength={200}
            onChange={(e) => setModel(e.target.value)}
            disabled={mutation.isPending}
            placeholder="Copy a chat model ID from your provider"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="personal-api-key">API key</Label>
        <Input
          id="personal-api-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={key}
          maxLength={4096}
          onChange={(e) => setKey(e.target.value)}
          disabled={mutation.isPending}
          placeholder={
            saved.configured && provider === saved.provider
              ? "Key saved — leave blank to keep it"
              : "Paste your key here"
          }
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="key-tokens">Maximum output tokens per request</Label>
        <Input
          id="key-tokens"
          type="number"
          min={64}
          max={8192}
          value={tokens}
          onChange={(e) => setTokens(Number(e.target.value))}
          disabled={mutation.isPending}
        />
        <p className="text-xs text-muted-foreground">
          This limits response length, not total spending or input tokens.
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          disabled={mutation.isPending}
        />
        Use my key for AI chat, summaries, and requested assistant plans
      </label>
      <p className="text-sm">
        {saved.verified_at
          ? `Last verified ${new Date(saved.verified_at).toLocaleString()}.`
          : saved.configured
            ? "Key saved; connection not verified."
            : "No personal key saved."}{" "}
        {saved.configured && !saved.enabled ? "Orovi's configured AI is selected." : ""}
      </p>
      <p className="text-xs text-muted-foreground">
        Test connection sends a short test prompt and may incur a small provider charge. Save
        changes before testing. Removing the key does not erase provider records or revoke the key
        at the provider.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={
            !saved.available ||
            mutation.isPending ||
            !model.trim() ||
            (!key && (!saved.configured || provider !== saved.provider)) ||
            tokens < 64 ||
            tokens > 8192 ||
            !Number.isInteger(tokens)
          }
          onClick={() => mutation.mutate("save")}
        >
          Save key settings
        </Button>
        <Button
          variant="outline"
          disabled={!saved.available || !saved.configured || dirty || mutation.isPending}
          onClick={() => mutation.mutate("test")}
        >
          Test connection
        </Button>
        <Button
          variant="outline"
          disabled={!saved.configured || mutation.isPending}
          onClick={() => mutation.mutate("remove")}
        >
          Remove key
        </Button>
      </div>
      {mutation.error && (
        <p role="alert" className="text-sm text-destructive">
          {mutation.error.message}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
