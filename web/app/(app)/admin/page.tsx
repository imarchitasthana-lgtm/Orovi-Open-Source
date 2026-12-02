"use client";

import { useState, useEffect } from "react";
import { Loader2, MessageSquare, X, Check, ChevronLeft, ChevronRight, Filter, Download, AlertTriangle, Mail, Calendar } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { apiCall } from "@/lib/api/client";
import { z } from "zod";

const ticketSchema = z.object({
  id: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  subject: z.string(),
  message: z.string(),
  contact: z.string().nullable(),
  category: z.string(),
  status: z.string(),
  resolved_at: z.string().nullable(),
});

const ticketsResponseSchema = z.array(ticketSchema);

interface Ticket {
  id: string;
  created_at: string;
  updated_at: string;
  subject: string;
  message: string;
  contact: string | null;
  category: string;
  status: string;
  resolved_at: string | null;
}

const CATEGORIES = ["general", "bug", "privacy", "ai", "billing", "feature"] as const;
const STATUSES = ["open", "closed"] as const;

export default function AdminDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    fetchTickets();
  }, [filterStatus, filterCategory, searchQuery]);

  async function fetchTickets() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus !== "all") params.set("status", filterStatus);
      const data = await apiCall({
        path: `/api/v1/support/tickets?${params.toString()}`,
        method: "GET",
        schema: ticketsResponseSchema,
      });
      setTickets(data);
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
    } finally {
      setLoading(false);
    }
  }

  async function closeTicket(ticketId: string) {
    try {
      await apiCall({
        path: `/api/v1/support/tickets/${ticketId}/close`,
        method: "PATCH",
        schema: ticketSchema,
      });
      setTickets(tickets.map(t => t.id === ticketId ? { ...t, status: "closed", resolved_at: new Date().toISOString() } : t));
    } catch (error) {
      console.error("Failed to close ticket:", error);
    }
  }

  async function sendReply() {
    if (!selectedTicket || !replyMessage.trim()) return;
    setSendingReply(true);
    try {
      // In a real implementation, this would send an email or in-app notification
      // For now, we'll just close the ticket with a note
      await apiCall({
        path: `/api/v1/support/tickets/${selectedTicket.id}/close`,
        method: "PATCH",
        schema: ticketSchema,
      });
      setTickets(tickets.map(t => t.id === selectedTicket.id ? { ...t, status: "closed", resolved_at: new Date().toISOString() } : t));
      setReplyDialogOpen(false);
      setReplyMessage("");
      setSelectedTicket(null);
    } catch (error) {
      console.error("Failed to send reply:", error);
    } finally {
      setSendingReply(false);
    }
  }

  function openReply(ticket: Ticket) {
    setSelectedTicket(ticket);
    setReplyDialogOpen(true);
    setReplyMessage("");
  }

  const filteredTickets = tickets.filter(t => {
    const matchesStatus = filterStatus === "all" || t.status === filterStatus;
    const matchesCategory = filterCategory === "all" || t.category === filterCategory;
    const matchesSearch = searchQuery === "" || 
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.contact?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === "open").length,
    closed: tickets.filter(t => t.status === "closed").length,
    bug: tickets.filter(t => t.category === "bug").length,
    feature: tickets.filter(t => t.category === "feature").length,
  };

  return (
    <>
      <div className="mx-auto flex h-[calc(100vh-4rem)] w-full max-w-7xl flex-col gap-6 px-4 py-6">
      <header>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor beta feedback, support tickets, and user issues
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { /* export CSV */ }}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button size="sm" onClick={fetchTickets} disabled={loading}>
              <Loader2 className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Tickets</p>
              </div>
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-destructive">{stats.open}</p>
                <p className="text-xs text-muted-foreground">Open</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-green-600">{stats.closed}</p>
                <p className="text-xs text-muted-foreground">Resolved</p>
              </div>
              <Check className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-amber-600">{stats.bug}</p>
                <p className="text-xs text-muted-foreground">Bug Reports</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-blue-600">{stats.feature}</p>
                <p className="text-xs text-muted-foreground">Feature Requests</p>
              </div>
              <Mail className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tickets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tickets Table */}
      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Support Tickets</CardTitle>
          <CardDescription>
            {filteredTickets.length} of {tickets.length} tickets shown
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[400px]">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Subject</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Contact</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Created</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                    </td>
                  </tr>
                ) : filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      No tickets found
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map(ticket => (
                    <tr key={ticket.id} className="hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() => openReply(ticket)}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-sm">{ticket.subject}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{ticket.message}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-xs">
                          {ticket.category.charAt(0).toUpperCase() + ticket.category.slice(1)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ticket.status === "open" ? "default" : "secondary"} className="text-xs">
                          {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        {ticket.contact || "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        <Calendar className="inline h-3 w-3 mr-1" />
                        {`${new Date(ticket.created_at).toLocaleDateString()}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openReply(ticket); }}>
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
    // Reply Dialog
    <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reply to Ticket</DialogTitle>
        </DialogHeader>
        {selectedTicket && (
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="font-medium">{selectedTicket.subject}</p>
              <p className="text-sm text-muted-foreground mt-1">{selectedTicket.message}</p>
              <p className="text-xs text-muted-foreground mt-2">
                From: {selectedTicket.contact || "Anonymous"} • {`${new Date(selectedTicket.created_at).toLocaleDateString()}`}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Your Reply</label>
              <Textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your response to the user..."
                rows={6}
                className="min-h-[120px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setReplyDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={sendReply} disabled={sendingReply || !replyMessage.trim()}>
                {sendingReply ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Reply & Close Ticket"
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
    </>
  );
}