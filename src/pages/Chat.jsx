import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { io } from "socket.io-client";
import { MessageSquare, Send, Circle, Check, CheckCheck, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";

const SOCKET_URL = API.replace(/\/api$/, "");

export default function Chat() {
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("user");
  const [me, setMe] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);

  const socketRef = useRef(null);
  const selectedRef = useRef(null);
  const conversationsRef = useRef([]);
  const messagesEndRef = useRef(null);

  selectedRef.current = selected;
  conversationsRef.current = conversations;

  const token = localStorage.getItem("token");

  const ensureConversationUser = async (userId) => {
    if (!userId) return null;
    const existing = conversationsRef.current.find((c) => c._id === userId);
    if (existing) return existing;
    try {
      const res = await fetch(`${API}/auth/user/${userId}`);
      if (!res.ok) return null;
      const user = await res.json();
      const entry = { ...user, lastMessage: "", lastTime: null, unreadCount: 0 };
      setConversations((prev) => (prev.some((c) => c._id === user._id) ? prev : [entry, ...prev]));
      return entry;
    } catch {
      return null;
    }
  };

  // Load current user & conversation list
  useEffect(() => {
    if (!token) return;
    const loadProfile = async () => {
      try {
        const res = await fetch(`${API}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const user = await res.json();
        setMe(user);

        const convRes = await fetch(`${API}/messages/conversations/${user._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (convRes.ok) {
          const list = await convRes.json();
          setConversations(list);
          conversationsRef.current = list;
        }
      } catch {
        toast.error("Failed to load chat");
      }
    };
    loadProfile();
  }, [token]);

  // Open direct thread when navigated to /chat?user=<id>
  useEffect(() => {
    if (!me || !targetUserId || targetUserId === me._id) return;
    const openTarget = async () => {
      const existing = conversationsRef.current.find((c) => c._id === targetUserId);
      if (existing) {
        setSelected(existing);
        return;
      }
      const added = await ensureConversationUser(targetUserId);
      if (added) setSelected(added);
    };
    openTarget();
  }, [me, targetUserId]);

  // Single persistent Socket.IO connection
  useEffect(() => {
    if (!me) return;
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on("connect", () => socket.emit("join", { userId: me._id }));
    socket.on("onlineUsers", (users) => setOnlineUsers(users));

    socket.on("receiveMessage", async (msg) => {
      const senderId = String(msg.senderId);
      const receiverId = String(msg.receiverId);
      const otherId = senderId === me._id ? receiverId : senderId;
      const isActive = selectedRef.current?._id === otherId;
      const isIncoming = senderId !== me._id;

      if (isActive) {
        setMessages((prev) =>
          msg._id && prev.some((m) => String(m._id) === String(msg._id)) ? prev : [...prev, msg]
        );
        if (isIncoming && msg._id) {
          socket.emit("markAsRead", { messageId: msg._id });
        }
      }

      const exists = conversationsRef.current.some((c) => c._id === otherId);
      if (exists) {
        setConversations((prev) => {
          const target = prev.find((c) => c._id === otherId);
          if (!target) return prev;
          const updated = {
            ...target,
            lastMessage: msg.message,
            lastTime: msg.timestamp,
            unreadCount: isIncoming && !isActive ? (target.unreadCount || 0) + 1 : isActive ? 0 : target.unreadCount || 0,
          };
          return [updated, ...prev.filter((c) => c._id !== otherId)];
        });
      } else {
        const added = await ensureConversationUser(otherId);
        if (added) {
          setConversations((prev) =>
            prev.map((c) =>
              c._id === otherId
                ? {
                    ...c,
                    lastMessage: msg.message,
                    lastTime: msg.timestamp,
                    unreadCount: isIncoming && !isActive ? 1 : 0,
                  }
                : c
            )
          );
        }
      }

      if (isIncoming) window.dispatchEvent(new Event("unreadUpdated"));
    });

    socket.on("messageDelivered", ({ messageId, deliveredAt }) => {
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(messageId) && m.status !== "Read"
            ? { ...m, status: "Delivered", deliveredAt }
            : m
        )
      );
    });

    socket.on("messageRead", ({ messageId, readAt }) => {
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(messageId) ? { ...m, status: "Read", readAt } : m
        )
      );
    });

    socket.on("threadRead", ({ readerId, readAt }) => {
      if (selectedRef.current?._id === String(readerId)) {
        setMessages((prev) =>
          prev.map((m) =>
            String(m.senderId) === me._id && m.status !== "Read"
              ? { ...m, status: "Read", readAt }
              : m
          )
        );
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [me]);

  // Load thread history & mark read when switching conversation
  const selectedId = selected?._id;
  useEffect(() => {
    if (!me || !selectedId || !token) return;
    const loadMessages = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await fetch(`${API}/messages/${me._id}/${selectedId}`, { headers });
        if (res.ok) setMessages(await res.json());

        await fetch(`${API}/messages/mark-read/${me._id}/${selectedId}`, {
          method: "PATCH",
          headers,
        });
        setConversations((prev) =>
          prev.map((c) => (c._id === selectedId ? { ...c, unreadCount: 0 } : c))
        );
        window.dispatchEvent(new Event("unreadUpdated"));
      } catch {
        toast.error("Failed to load messages");
      }
    };
    loadMessages();
  }, [me, selectedId, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!draft.trim() || !me || !selected || !socketRef.current) return;
    socketRef.current.emit("sendMessage", {
      senderId: me._id,
      receiverId: selected._id,
      message: draft.trim(),
    });
    setDraft("");
  };

  const handleDeleteChat = async () => {
    if (!me || !selected || !window.confirm(`Delete your conversation with ${selected.firstName}?`)) return;
    try {
      const res = await fetch(`${API}/messages/${me._id}/${selected._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return toast.error("Failed to delete conversation");
      setMessages([]);
      setConversations((prev) => prev.filter((c) => c._id !== selected._id));
      setSelected(null);
      window.dispatchEvent(new Event("unreadUpdated"));
      toast.success("Conversation deleted");
    } catch {
      toast.error("Error deleting conversation");
    }
  };

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      `${c.firstName || ""} ${c.lastName || ""} ${c.email || ""}`.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  if (!token) {
    return (
      <div className="page-shell">
        <Navbar />
        <div className="page-container max-w-lg">
          <div className="empty-state">
            <div className="h-14 w-14 rounded-xl bg-blue-50 text-accent flex items-center justify-center mx-auto mb-4">
              <MessageSquare size={24} />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">Sign in to chat</h3>
            <p className="text-sm mb-5">Log in to message landlords and tenants.</p>
            <Link to="/login" className="btn-primary">Go to Login</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Navbar />
      <div className="page-container max-w-5xl">
        <span className="eyebrow">Messages</span>
        <h2 className="page-title mb-2">Chat</h2>
        <p className="page-subtitle mb-8">Connect directly with landlords and tenants.</p>

        <div className="card overflow-hidden grid md:grid-cols-3 h-[65vh] min-h-[480px]">
          <div className="border-r border-slate-100 flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-100 space-y-2.5">
              <div className="font-bold text-slate-800">
                Conversations <span className="text-slate-400 font-normal">({conversations.length})</span>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search people..."
                  className="input !py-2 !pl-9 !text-xs"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <p className="p-5 text-sm text-slate-400">
                  {conversations.length === 0
                    ? "No conversations yet. Open any listing and click Message Owner to start chatting."
                    : "No matching conversations."}
                </p>
              ) : (
                filteredConversations.map((c) => {
                  const online = onlineUsers.includes(c._id);
                  const unread = c.unreadCount || 0;
                  return (
                    <button
                      key={c._id}
                      onClick={() => setSelected(c)}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-slate-50 transition ${
                        selected?._id === c._id ? "bg-blue-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={c.profilePicture || "/avatar.png"}
                          alt="avatar"
                          className="h-10 w-10 rounded-full object-cover bg-slate-100"
                        />
                        {online && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm text-slate-900 truncate">
                            {c.firstName} {c.lastName}
                          </p>
                          {unread > 0 && (
                            <span className="bg-ink text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
                              {unread}
                            </span>
                          )}
                        </div>
                        <p className={`text-xs truncate ${unread > 0 ? "text-slate-900 font-semibold" : "text-slate-500"}`}>
                          {c.lastMessage || "Start a conversation"}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="md:col-span-2 flex flex-col bg-slate-50/40">
            {selected ? (
              <>
                <div className="px-5 py-3.5 border-b border-slate-100 bg-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={selected.profilePicture || "/avatar.png"}
                      alt="avatar"
                      className="h-9 w-9 rounded-full object-cover bg-slate-100"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {selected.firstName} {selected.lastName}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Circle
                          size={8}
                          className={
                            onlineUsers.includes(selected._id)
                              ? "fill-emerald-500 text-emerald-500"
                              : "fill-slate-300 text-slate-300"
                          }
                        />
                        {onlineUsers.includes(selected._id) ? "Online" : "Offline"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleDeleteChat}
                    title="Delete conversation"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {messages.length === 0 && (
                    <p className="text-center text-sm text-slate-400 py-12">
                      Say hello to {selected.firstName} 👋
                    </p>
                  )}
                  {messages.map((m) => {
                    const isMine = String(m.senderId) === me?._id;
                    return (
                      <div key={m._id || m.timestamp} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[75%] px-4 py-2.5 rounded-xl text-sm shadow-sm ${
                            isMine
                              ? "bg-ink text-white rounded-br-sm"
                              : "bg-white text-slate-800 border border-slate-100 rounded-bl-sm"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.message}</p>
                          <div className={`flex items-center justify-end gap-1 text-[10px] mt-1 ${isMine ? "text-slate-300" : "text-slate-400"}`}>
                            {m.timestamp && (
                              <span>
                                {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            )}
                            {isMine &&
                              (m.status === "Read" ? (
                                <CheckCheck size={12} className="text-emerald-400" />
                              ) : m.status === "Delivered" ? (
                                <CheckCheck size={12} />
                              ) : (
                                <Check size={12} />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-100 flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message..."
                    className="input !py-2.5"
                  />
                  <button type="submit" disabled={!draft.trim()} className="btn-primary !px-4">
                    <Send size={17} />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                <div className="h-16 w-16 rounded-xl bg-blue-50 text-accent flex items-center justify-center mb-4">
                  <MessageSquare size={28} />
                </div>
                <p className="font-semibold text-slate-600">Select a conversation</p>
                <p className="text-sm mt-1">Choose someone from the list or click Message on any listing.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
