"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Send, X } from "lucide-react";
import { MascotCapsule } from "@/components/shared/MascotCapsule";
import { useAppState } from "@/context/AppStateContext";
import {
  buildDiyLocationReply,
  toLocationCapacitySummaries,
} from "@/lib/data/diy-ai-context";
import type { LocationCapacitySummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RivaMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const RIVA_QUICK_CHIPS = [
  "Audit Bilas 2x",
  "Rakit Studio 3D",
  "Cek Kuota DIY",
] as const;

const INITIAL_RIVA_MESSAGES: RivaMessage[] = [
  {
    id: "riva-welcome",
    role: "assistant",
    text: "Botol PET bersih terdeteksi! Potensi +40 Poin, rakit 3D, atau cek titik setor se-DIY.",
  },
];

function buildOfflineRivaReply(
  question: string,
  locationsSummary?: LocationCapacitySummary[]
): string {
  const locationReply = buildDiyLocationReply(question, locationsSummary);
  if (locationReply) return locationReply;

  const q = question.toLowerCase();
  if (q.includes("bilas") || q.includes("audit") || q.includes("pet")) {
    return "Audit Bilas 2x: Lepas label & cincin tutup botol PET, bilas 2x dengan air bersih secukupnya, lalu tiriskan agar bebas noda manis dan meraih +40 Poin Hijau.";
  }
  if (q.includes("studio") || q.includes("rakit") || q.includes("3d")) {
    return "Rakit Studio 3D: Potong botol di Garis Potong AR sepertiga atas, balik corong, selipkan sumbu kain kapiler, lalu isi media & bibit di tab Daur 3D.";
  }
  return "Saya Riva, Copilot DAURIVA se-DIY. Saat ini koneksi sedang offline — pilih Audit Bilas 2x, Rakit Studio 3D, atau Cek Kuota DIY di atas.";
}

export function RivaAssistant() {
  const { locations, upcycleContext, activeScanContext } = useAppState();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<RivaMessage[]>(INITIAL_RIVA_MESSAGES);
  const [inputValue, setInputValue] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);

  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [isOpen, messages, isSending]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: RivaMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputValue("");
    setIsSending(true);

    const locationsSummary = toLocationCapacitySummaries(locations);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-4).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          upcycleContext,
          scanContext: activeScanContext,
          locationsSummary,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { answer?: string };
        const answerText =
          data.answer?.trim() || buildOfflineRivaReply(trimmed, locationsSummary);
        setMessages((prev) => [
          ...prev,
          {
            id: `riva-${Date.now()}`,
            role: "assistant",
            text: answerText,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `riva-${Date.now()}`,
            role: "assistant",
            text: buildOfflineRivaReply(trimmed, locationsSummary),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `riva-${Date.now()}`,
          role: "assistant",
          text: buildOfflineRivaReply(trimmed, locationsSummary),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  return (
    <>
      {/* Floating Riva • Copilot DAURIVA Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Riva Copilot DAURIVA"
            initial={
              shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }
            }
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-4 bottom-38 z-40 w-[calc(100vw-2rem)] max-w-[340px] overflow-hidden rounded-3xl border border-emerald-950/10 bg-white/95 shadow-2xl shadow-emerald-950/20 backdrop-blur-xl sm:max-w-[380px] sm:w-[380px] md:right-6 md:bottom-20"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-emerald-950/8 bg-white/80 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50/70">
                  <MascotCapsule size="xs" status="scan" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold tracking-tight text-[#05241B]">
                    Riva • Copilot DAURIVA
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>Online</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup jendela chat Riva"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-[#05241B]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {(upcycleContext || activeScanContext) && (
              <div className="border-b border-emerald-950/8 bg-emerald-50/75 px-4 py-2 text-[11px] font-medium text-[#0F5132]">
                {upcycleContext ? (
                  <p className="truncate">
                    Konteks Aktif: <strong>{upcycleContext.detectedObject}</strong> •{" "}
                    {upcycleContext.selectedCategory} •{" "}
                    {upcycleContext.availableTools.length > 0
                      ? upcycleContext.availableTools.join(", ")
                      : "Tanpa lem"}
                  </p>
                ) : activeScanContext ? (
                  <p className="truncate">
                    Scan Aktif:{" "}
                    <strong>
                      {activeScanContext.items[0]?.name ?? "Sampah Terdeteksi"}
                    </strong>{" "}
                    ({activeScanContext.items[0]?.category ?? "terpilah"})
                  </p>
                ) : null}
              </div>
            )}

            {/* Conversation History */}
            <div className="max-h-[250px] space-y-3 overflow-y-auto px-4 py-3.5 [scrollbar-width:thin]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-end gap-2",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
                      <MascotCapsule size="xs" status="scan" />
                    </span>
                  )}
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs",
                      msg.role === "user"
                        ? "rounded-br-md bg-[#05241B] text-white"
                        : "rounded-bl-md border border-emerald-950/8 bg-[#F2F6F4] text-[#05241B]"
                    )}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {isSending && (
                <div className="flex items-end gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
                    <MascotCapsule size="xs" status="scan" />
                  </span>
                  <div className="rounded-2xl rounded-bl-md border border-emerald-950/8 bg-[#F2F6F4] px-3.5 py-2 text-xs font-medium text-zinc-500">
                    Riva sedang mengetik...
                  </div>
                </div>
              )}

              <div ref={threadEndRef} />
            </div>

            {/* 3 Quick Action Chips */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-emerald-950/6 bg-[#FAFDFC] px-4 pt-2.5 pb-2">
              {RIVA_QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(chip)}
                  className="cursor-pointer rounded-full border border-emerald-950/12 bg-white px-3 py-1 text-[11px] font-semibold text-[#05241B] shadow-2xs transition-colors hover:border-emerald-500/60 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Message Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-emerald-950/8 bg-white px-3.5 py-2.5"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Tanyakan sesuatu ke Riva..."
                className="min-w-0 flex-1 rounded-full bg-[#F4F7F6] px-4 py-2 text-xs text-[#05241B] placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-500/35 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSending || !inputValue.trim()}
                aria-label="Kirim pesan ke Riva"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#05241B] text-white shadow-sm transition-colors hover:bg-[#0C3B2D] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* High-Contrast Dark Trigger Pill: Tanya Riva */}
      <div className="fixed right-4 bottom-24 z-40 md:right-6 md:bottom-6">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-emerald-400/30 bg-[#05241B] px-4 py-2.5 text-sm font-semibold text-white shadow-xl shadow-emerald-950/35 transition-all hover:bg-[#0A382B] active:scale-[0.97]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 shadow-inner">
            <MascotCapsule size="xs" status="scan" />
          </span>
          <span>Tanya Riva</span>
        </button>
      </div>
    </>
  );
}
