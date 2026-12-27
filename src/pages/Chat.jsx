import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import API from "../utils/api";
import Navbar from "../components/Navbar";

const SOCKET_URL = API.replace(/\/api$/, "");

export default function Chat() {
  const [me, setMe] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const loadProfile = async () => {
      try {
        const res = await fetch(`${API}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const user = await res.json();
        setMe(user);

        const convRes = await fetch(`${API}/messages/conversations/${user._id}`);
        if (convRes.ok) setConversations(await convRes.json());
      } catch {
        toast.error("Failed to load chat");
      }
    };
    loadProfile();
  }, []);

  useEffect(() => {
    if (!me) return;
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", { userId: me._id });
    });
    socket.on("onlineUsers", (users) => setOnlineUsers(users));
    socket.on("receiveMessage", (msg) => {
      const otherId = msg.senderId === me._id ? msg.receiverId : msg.senderId;
      if (selected && otherId === selected._id) {
        setMessages((prev) => [...prev, msg]);
        if (!msg.self && msg._id) socket.emit("markAsRead", { messageId: msg._id });
      } else {
        setConversations((prev) =>
          prev.map((c) =>
            c._id === otherId ? { ...c, lastMessage: msg.message, lastTime: msg.timestamp } : c
          )
        );
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [me, selected]);

  useEffect(() => {
    if (!me || !selected) return;
    const loadMessages = async () => {
      try {
        const res = await fetch(`${API}/messages/${me._id}/${selected._id}`);
        if (res.ok) setMessages(await res.json());
        await fetch(`${API}/messages/mark-read/${me._id}/${selected._id}`, {
          method: "PATCH",
        });
      } catch {
        toast.error("Failed to load messages");
      }
    };
    loadMessages();
  }, [me, selected]);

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

  if (!localStorage.getItem("token")) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center p-16">
          <p className="text-gray-600 mb-4">Please log in to use chat.</p>
          <Link to="/login" className="text-blue-600 hover:underline">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto p-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Chat</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white rounded-lg shadow overflow-hidden">
          <div className="border-r min-h-[60vh]">
            <div className="p-4 font-semibold border-b">Conversations</div>
            {conversations.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">No conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c._id}
                  onClick={() => setSelected(c)}
                  className={`w-full text-left px-4 py-3 border-b hover:bg-gray-50 ${
                    selected?._id === c._id ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {c.firstName} {c.lastName}
                      {onlineUsers.includes(c._id) && (
                        <span className="ml-2 text-xs text-green-600">● online</span>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{c.lastMessage}</p>
                </button>
              ))
            )}
          </div>

          <div className="md:col-span-2 flex flex-col min-h-[60vh]">
            {selected ? (
              <>
                <div className="p-4 font-semibold border-b">
                  {selected.firstName} {selected.lastName}
                </div>
                <div className="flex-1 p-4 overflow-y-auto space-y-3">
                  {messages.map((m) => (
                    <div
                      key={m._id || m.timestamp}
                      className={`max-w-[70%] p-3 rounded-lg ${
                        m.senderId === me?._id
                          ? "bg-blue-600 text-white ml-auto"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {m.message}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSend} className="p-3 border-t flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 p-2 border rounded"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-5 rounded hover:bg-blue-700"
                  >
                    Send
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                Select a conversation to start chatting
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
