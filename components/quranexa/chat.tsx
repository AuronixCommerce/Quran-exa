"use client";

import {
  conversationCue,
  welcome,
  isFollowUp,
  wantsMore,
  type Cue,
} from "@/lib/quranexa/intent";
import { topicTitle } from "@/lib/quranexa/chat-name";
import {
  Sparkles,
  Feather,
  Scale,
  ScrollText,
  Check,
  BookOpenText,
  Languages,
} from "lucide-react";
import { takeQuestion } from "@/lib/quranexa/compose";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Globe2,
  ArrowUp,
  BookOpen,
  Copy,
  Flag,
  History,
  ArrowDown,
  BookMarked,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { DeleteButton } from "./account";
import { Choice } from "./controls";
import { useQ } from "./context";
import { SourceCard } from "./passages";
import {
  ChatStart,
  ChatReference,
  useChatWords,
  type Chapter,
  type Attachment,
} from "./chat-tools";
import { Typewriter } from "./typewriter";
import { ChamberRoom, LightSlot } from "./chamber";
import { ThinkingNote } from "./thinking";

import { languageOptions } from "@/lib/quranexa/i18n";
import { sourceLabel } from "@/lib/quranexa/labels";
import { Source } from "@/lib/quranexa/types";

type Answer = {
  online?: { state: string; sourceIds: string[] };
  claims: { text: string; sourceIds: string[] }[];
  sources: Source[];
  suggestions: string[];
  language: string;
};

type Turn = {
  cue?: Cue;
  question: string;
  answer?: Answer;
  error?: string;
  sources?: Source[];
};

export function Chat({
  chapters,
  initialQuestion = "",
  context,
}: {
  chapters: Chapter[];
  initialQuestion?: string;
  context?: Source | null;
}) {
  const { locale, d, prefs, setPrefs, items, save, signedIn, ready, user } =
    useQ();
  const [remaining, setRemaining] = useState<number | null>(null);
  const [motion, setMotion] = useState(true);
  const renameTarget = useRef("");
  const latestItems = useRef(items);
  useEffect(() => {
    latestItems.current = items;
  }, [items]);
  useEffect(() => {
    try {
      if (localStorage.getItem("quranexa:animate-answers") === "off")
        setMotion(false);
    } catch {}
  }, []);
  const [naming, setNaming] = useState(false);
  const names = useRef(new Map<string, { title: string; titleKind: string }>());
  const requests = useRef(new Map<string, Promise<string>>());
  const [options, setOptions] = useState(false);
  const [online, setOnline] = useState(false);
  const [animated, setAnimated] = useState(false);
  const [question, setQuestion] = useState(initialQuestion);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("ask");
  const [search, setSearch] = useState("");
  const searchText = search.trim().toLowerCase();
  const t = useChatWords();
  const [attached, setAttached] = useState<Attachment | null>(
    context ? { id: context.id, label: sourceLabel(context, locale) } : null,
  );
  const [preview, setPreview] = useState<Source | "choose" | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const [flare, setFlare] = useState(-1);
  const [focused, setFocused] = useState(false);
  const [below, setBelow] = useState(false);
  const verseRef = attached?.id.match(/^quran:(\d+):(\d+)$/);
  const chapter = verseRef
    ? chapters.find((s) => s.id === Number(verseRef[1]))
    : null;
  const subject =
    chapter && verseRef
      ? (locale === "en" ? chapter.transliteration : chapter.name) +
        " " +
        verseRef[1] +
        ":" +
        verseRef[2]
      : attached?.label || (attached ? d.sources : undefined);
  const attachLabel = t("Attach a verse", "آیت شامل کریں", "أرفق آية");
  const jumpLabel = t("Jump to latest", "تازہ ترین پیغام", "انتقل لآخر رسالة");
  const modeNames: Record<string, string> = {
    ask: d.ask,
    find: d.find,
    hadith: d.hadith,
    compare: d.compare,
    tafsir: d.tafsir,
    explain: d.explain,
    simple: d.simple,
  };
  function withReferences(answer: Answer) {
    const citations = answer.sources.map(
      (s, i) =>
        "[" +
        (i + 1) +
        "] " +
        sourceLabel(s, locale) +
        (s.url?.startsWith("/") && !s.url.startsWith("//")
          ? " " + location.origin + "/" + locale + s.url
          : ""),
    );
    const body = answer.claims
      .map((c) =>
        [
          c.text,
          ...c.sourceIds
            .map((id) => answer.sources.findIndex((s) => s.id === id))
            .filter((i) => i >= 0)
            .map((i) => "[" + (i + 1) + "]"),
        ].join(" "),
      )
      .join("\n\n");
    return citations.length ? body + "\n\n" + citations.join("\n") : body;
  }
  const [report, setReport] = useState<Answer | null>(null);
  const [reason, setReason] = useState("citation");
  const [details, setDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [rename, setRename] = useState<any | null>(null);
  const [newName, setNewName] = useState("");

  const abort = useRef<AbortController | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const latestTurn = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const follow = useRef(true);
  const restored = useRef(false);
  useEffect(() => {
    const panel = scroller.current;
    if (!panel) return;
    const measure = () =>
      setBelow(panel.scrollHeight - panel.clientHeight - panel.scrollTop > 110);
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    const list = panel.querySelector(".chat-turns");
    if (list) observer.observe(list);
    panel.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      panel.removeEventListener("scroll", measure);
    };
  }, []);

  useEffect(() => {
    const frame = scroller.current?.closest<HTMLElement>("[lang][dir]");
    const viewport = window.visualViewport;
    if (!viewport || !frame) return;
    function resize() {
      if (!viewport || !frame || viewport.scale !== 1) return;
      frame.style.setProperty("--chat-height", viewport.height + "px");
      frame.style.setProperty("--chat-top", viewport.offsetTop + "px");
      frame.classList.toggle(
        "typing-small",
        viewport.height < 475 || window.innerHeight - viewport.height > 125,
      );
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
      frame.style.removeProperty("--chat-height");
      frame.style.removeProperty("--chat-top");
      frame.classList.remove("typing-small");
    };
  }, []);
  useEffect(() => {
    const area = composer.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = area.scrollHeight + "px";
  }, [question]);
  const queued = useRef("");
  useEffect(() => {
    if (initialQuestion || context) return;
    const url = new URL(window.location.href);
    const text = takeQuestion(url.searchParams.get("draft"));
    if (!text) return;
    restored.current = true;
    queued.current = text;
    setQuestion(text);
    url.searchParams.delete("draft");
    window.history.replaceState(
      window.history.state,
      "",
      url.pathname + url.search,
    );
  }, [initialQuestion, context]);

  useEffect(() => {
    if (!queued.current || question !== queued.current || !ready || busy)
      return;
    const text = queued.current;
    queued.current = "";
    void send(text);
  }, [question, ready, signedIn, remaining, busy]);

  const chats = items
    .filter(
      (x) =>
        x.kind === "chat" &&
        (!searchText ||
          x.value?.title?.toLowerCase().includes(searchText) ||
          x.value?.turns?.some((turn: Turn) =>
            [
              turn.question,
              ...(turn.answer?.claims || []).map((c) => c.text),
            ].some((line) => line?.toLowerCase().includes(searchText)),
          )),
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);

  useEffect(() => {
    if (
      !ready ||
      restored.current ||
      initialQuestion ||
      context ||
      turns.length
    )
      return;
    if (queued.current || question.trim()) return;
    const recent = chats.find(
      (c) =>
        c.value.turns?.at(-1)?.cue ||
        c.value.turns?.at(-1)?.answer?.language === locale,
    );
    if (recent) {
      setTurns(restoreTurns(recent.value.turns));
      setId(recent.id);
      setAttached(recent.value.context || null);
    }
    restored.current = true;
  }, [ready, chats, initialQuestion, context, turns.length]);

  useEffect(() => {
    // Reveal the newest question below both sticky bars. Never chase the
    // growing response while someone is reading or scrolling to a source.
    if (!turns.length || !follow.current) return;
    const frame = requestAnimationFrame(() => {
      const panel = scroller.current;
      const latest = latestTurn.current;
      if (!panel || !latest) return;
      panel.scrollTo({
        top:
          panel.scrollTop +
          latest.getBoundingClientRect().top -
          panel.getBoundingClientRect().top -
          14,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      follow.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [turns.length, id, busy]);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    if (signedIn) {
      setRemaining(null);
      return;
    }
    const controller = new AbortController();
    fetch("/api/guest", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => {
        if (v && !controller.signal.aborted)
          setRemaining((n) => n ?? v.remaining);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [signedIn]);

  async function makeTitle(q: string) {
    try {
      const r = await fetch("/api/chat-title", {
        signal: AbortSignal.timeout(9500),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, language: prefs.aiLanguage }),
      });
      const v = await r.json();
      return String(v.title || topicTitle(q, prefs.aiLanguage)).slice(0, 65);
    } catch {
      return topicTitle(q, prefs.aiLanguage);
    }
  }

  async function saveConversation(
    chatId: string,
    base: Turn[],
    completed: Turn[],
    q: string,
  ) {
    const previous = latestItems.current.find((x) => x.id === chatId)?.value;
    const prior = names.current.get(chatId) ?? previous;
    const topic = completed.find((turn) => !turn.cue && !turn.error);
    const first = base[0]?.question || q;
    const keepTitle =
      prior?.titleKind === "manual" ||
      prior?.titleKind === "auto" ||
      (!prior?.titleKind && prior?.title && !first.startsWith(prior.title));
    let title = prior?.title || topicTitle(first, prefs.aiLanguage);
    let titleKind = prior?.titleKind || (keepTitle ? "manual" : "pending");
    if (!keepTitle && topic) {
      title = await (requests.current.get(chatId) ?? makeTitle(topic.question));
      titleKind = "auto";
    } else if (!keepTitle && !topic)
      title = t("New conversation", "نئی گفتگو", "محادثة جديدة");
    requests.current.delete(chatId);
    names.current.set(chatId, { title, titleKind });
    await save(chatId, "chat", {
      title,
      titleKind,
      firstQuestion: previous?.firstQuestion || base[0]?.question || q,
      turns: completed,
      context: attached ? { id: attached.id } : null,
      createdAt: previous?.createdAt || Date.now(),
      updatedAt: Date.now(),
    });
  }

  function enqueueSave(...args: Parameters<typeof saveConversation>) {
    writes.current = writes.current
      .then(() => saveConversation(...args))
      .catch(() => {
        toast.error(d.tryAgain);
      });
  }

  async function send(q = question, regenerate = false) {
    const trimmed = q.trim();
    if (trimmed.length < 2 || busy) return;
    queued.current = "";
    if (!ready) {
      queued.current = trimmed;
      setQuestion(trimmed);
      toast(d.loading);
      return;
    }
    const cue = conversationCue(trimmed);
    if (cue) {
      restored.current = true;
      follow.current = true;
      const chatId = id || "chat:" + crypto.randomUUID();
      const base = regenerate ? turns.slice(0, -1) : turns;
      const completed: Turn[] = [...base, { question: trimmed, cue }];
      setId(chatId);
      setQuestion("");
      setTurns(completed);
      enqueueSave(chatId, base, completed, trimmed);
      return;
    }
    if (!signedIn && remaining === 0) {
      toast(d.quotaReached);
      return;
    }

    follow.current = true;
    setAnimated(true);
    restored.current = true;
    const chatId = id || `chat:${crypto.randomUUID()}`;
    setId(chatId);
    const base = regenerate ? turns.slice(0, -1) : turns;
    if (
      (!base.some((turn) => !turn.cue && !turn.error) &&
        !names.current.has(chatId)) ||
      names.current.get(chatId)?.titleKind === "pending"
    ) {
      requests.current.set(chatId, makeTitle(trimmed));
    }
    const previous = base.filter((t) => t.answer || t.sources?.length).at(-1);
    setTurns([...base, { question: trimmed }]);
    if (!regenerate) setQuestion("");
    setBusy(true);

    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 55000);

    try {
      const token = user ? await user.getIdToken() : "";
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: trimmed,
          online,
          language: prefs.aiLanguage,
          mode,
          context: attached?.id,
          related: isFollowUp(trimmed) || wantsMore(trimmed)
            ? (previous?.answer?.sources || previous?.sources || [])
                .slice(0, 3)
                .map((s) => s.id)
            : [],
        }),
        signal: controller.signal,
      });

      if (response.headers.has("X-Quranexa-Remaining")) {
        setRemaining(Number(response.headers.get("X-Quranexa-Remaining")));
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({ error: d.tryAgain }));
        if (
          data.type === "library" &&
          Array.isArray(data.sources) &&
          data.sources.length
        ) {
          const completed: Turn[] = [
            ...base,
            { question: trimmed, sources: data.sources },
          ];
          setTurns(completed);
          enqueueSave(chatId, base, completed, trimmed);
          return;
        }
        if (data.remaining === 0) setRemaining(0);
        const completed: Turn[] = [
          ...base,
          {
            question: trimmed,
            error:
              locale === "ur" && /[a-z]/i.test(data.error || "")
                ? d.tryAgain
                : data.error || d.tryAgain,
            sources: data.sources,
          },
        ];
        setTurns(completed);
        enqueueSave(chatId, base, completed, trimmed);
        return;
      }

      if (!response.body) {
        const completed: Turn[] = [
          ...base,
          { question: trimmed, error: d.tryAgain },
        ];
        setTurns(completed);
        enqueueSave(chatId, base, completed, trimmed);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalAnswer: Answer | null = null;
      let streamError = "";
      let partial: Answer = {
        claims: [],
        sources: [],
        suggestions: [],
        language: prefs.aiLanguage,
      };

      while (true) {
        const piece = await reader.read();
        if (piece.done) break;
        buffer += decoder.decode(piece.value, { stream: true });
        let newline = buffer.indexOf("\n");
        while (newline >= 0) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          newline = buffer.indexOf("\n");
          if (!line) continue;
          try {
            const event = JSON.parse(line);
            if (event.type === "welcome" && event.cue === "unrelated") {
              const completed: Turn[] = [
                ...base,
                { question: trimmed, cue: "unrelated" },
              ];
              setTurns(completed);
              enqueueSave(chatId, base, completed, trimmed);
              return;
            }
            if (event.type === "claim" && event.claim) {
              const sourceMap = new Map<string, Source>();
              [...partial.sources, ...(event.sources || [])].forEach(
                (source: Source) => sourceMap.set(source.id, source),
              );
              partial = {
                ...partial,
                claims: [...partial.claims, event.claim],
                sources: [...sourceMap.values()],
                language: event.language || partial.language,
              };
              setTurns([...base, { question: trimmed, answer: partial }]);
            }
            if (event.type === "answer") finalAnswer = event.answer;
            if (event.type === "error") streamError = event.error || d.tryAgain;
          } catch {}
        }
      }

      const completed: Turn[] =
        streamError || !finalAnswer
          ? [...base, { question: trimmed, error: streamError || d.tryAgain }]
          : [...base, { question: trimmed, answer: finalAnswer }];
      setTurns(completed);
      enqueueSave(chatId, base, completed, trimmed);
    } catch (error) {
      if (!timedOut && (error as Error).name === "AbortError") {
        setTurns(turns);
        setQuestion((draft) => draft || (regenerate ? question : trimmed));
      } else {
        const failed: Turn[] = [
          ...base,
          { question: trimmed, error: d.tryAgain },
        ];
        setTurns(failed);
        enqueueSave(chatId, base, failed, trimmed);
      }
    } finally {
      window.clearTimeout(timeout);
      setBusy(false);
    }
  }

  async function feedback(answer: Answer, type: "helpful" | "report") {
    try {
      const token = user ? await user.getIdToken() : "";
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          type,
          reason: type === "report" ? reason : undefined,
          details: type === "report" ? details : undefined,
          answer: answer.claims.map((c) => c.text).join("\n"),
          sources: answer.sources.map((s) => s.id),
        }),
      });
      if (!response.ok) throw new Error("feedback");
      toast.success(d.reportThanks);
      setReport(null);
    } catch {
      toast.error(d.tryAgain);
    }
  }

  function newChat() {
    if (busy) return;
    restored.current = true;
    follow.current = true;
    queued.current = "";
    setTurns([]);
    setId("");
    setQuestion("");
    setAttached(null);
    setMode("ask");
    scroller.current?.scrollTo(0, 0);
    composer.current?.focus({ preventScroll: true });
  }

  function loadChat(chat: any) {
    if (busy) return;
    queued.current = "";
    setAnimated(false);
    setTurns(restoreTurns(chat.value.turns));
    setId(chat.id);
    setAttached(chat.value.context || null);
    setQuestion("");
    setMode("ask");
    setSearch("");
    follow.current = true;
  }

  function restoreTurns(stored: Turn[] = []) {
    return stored.map<Turn>((t) => {
      const cue = t.error ? conversationCue(t.question) : null;
      return cue ? { question: t.question, cue } : t;
    });
  }
  const webLabel =
    locale === "ur"
      ? "قرآن کی آن لائن تلاش"
      : locale === "ar"
        ? "بحث قرآني على الويب"
        : "Quran web search";
  const currentTitle =
    items.find((it) => it.kind === "chat" && it.id === id)?.value?.title ||
    (turns.length && !turns[0].cue
      ? topicTitle(turns[0].question, prefs.aiLanguage)
      : d.ask);
  const optionLabel =
    locale === "ur"
      ? "گفتگو کی ترتیبات"
      : locale === "ar"
        ? "إعدادات المحادثة"
        : "Chat settings";
  const newest = turns.at(-1),
    searching = busy && !newest?.answer && !newest?.error;
  return (
    <div
      ref={room}
      className="chat-page exa-chat"
      data-motion={motion}
      data-welcome={!turns.length}
    >
      <ChamberRoom
        page={room}
        motion={motion}
        typed={question.length}
        flare={flare}
        lamps={(newest?.answer?.sources || newest?.sources || []).length}
        mood={
          searching
            ? "search"
            : focused && question
              ? "listen"
              : newest?.answer
                ? "answer"
                : "rest"
        }
      />
      {!!turns.length && <LightSlot place="side" rank={3} />}
      <div className="chat-toolbar">
        <span>
          <span className="exa-ai nav-ai" aria-hidden />
          <bdi className="thread-title" key={currentTitle}>
            {currentTitle}
          </bdi>
        </span>
        <div>
          <Sheet>
            <SheetTrigger className="button secondary" aria-label={d.chats}>
              <History size={16} />
              <span>{d.chats}</span>
            </SheetTrigger>
            <SheetContent
              className="chat-history"
              side={locale === "en" ? "left" : "right"}
            >
              <SheetTitle>{d.chats}</SheetTitle>
              <div className="input-wrap">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t(
                    "Search questions and answers",
                    "سوالات اور جوابات تلاش کریں",
                    "ابحث في الأسئلة والأجوبة",
                  )}
                  aria-label={d.searchChats}
                />
              </div>
              {chats.map((chat) => (
                <div className="chat-history-item" key={chat.id}>
                  <SheetClose asChild>
                    <button
                      disabled={busy}
                      aria-current={chat.id === id ? "true" : undefined}
                      onClick={() => loadChat(chat)}
                    >
                      <span dir="auto">{chat.value.title}</span>
                      <small>
                        {new Date(chat.updatedAt).toLocaleDateString(locale, {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        · {chat.value.turns?.length || 0}{" "}
                        {t("Q&A", "سوالات", "سؤال")}
                      </small>
                    </button>
                  </SheetClose>
                  <button
                    className="icon-button"
                    aria-label={d.rename}
                    onClick={() => {
                      setRename(chat);
                      renameTarget.current = chat.id;
                      setNewName(chat.value.title);
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                  <DeleteButton id={chat.id} />
                </div>
              ))}
              {!chats.length && (
                <p>{search.trim() ? d.noResults : d.noChats}</p>
              )}
            </SheetContent>
          </Sheet>
          <button
            className="button secondary"
            disabled={busy}
            aria-label={d.newChat}
            onClick={newChat}
          >
            <Plus size={17} />
            <span>{d.newChat}</span>
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="message-scroll"
        role="region"
        aria-label={d.chats}
        tabIndex={0}
      >
        {!turns.length && (
          <ChatStart
            subject={subject}
            onChoose={(prompt, next) => {
              setMode(next);
              setQuestion(prompt);
              composer.current?.focus({ preventScroll: true });
            }}
          />
        )}
        <div className="chat-turns" aria-busy={busy}>
          {turns.map((turn, index) => (
            <div
              className="chat-turn"
              ref={index === turns.length - 1 ? latestTurn : null}
              key={`${index}-${turn.question}`}
            >
              <div className="ask-row">
                <button
                  className="ask-reuse"
                  disabled={busy}
                  aria-label={t(
                    "Reuse question",
                    "دوبارہ سوال لکھیں",
                    "استخدم السؤال مجددًا",
                  )}
                  title={t(
                    "Reuse question",
                    "دوبارہ سوال لکھیں",
                    "استخدم السؤال مجددًا",
                  )}
                  onClick={() => {
                    setQuestion(turn.question);
                    composer.current?.focus({ preventScroll: true });
                  }}
                >
                  <Pencil size={14} />
                </button>
                <div className="user-message" dir="auto">
                  {turn.question}
                </div>
              </div>
              <div className="assistant-message">
                <div className="assistant-label">
                  {index === turns.length - 1 ? (
                    <LightSlot place="voice" rank={1}>
                      <span className="exa-ai" />
                    </LightSlot>
                  ) : (
                    <span aria-hidden="true" className="exa-ai" />
                  )}{" "}
                  <bdi>{d.brand}</bdi>{" "}
                  {!turn.cue && !turn.error && turn.answer && (
                    <small>{d.explanation}</small>
                  )}
                </div>
                {turn.cue && (
                  <div className="answer-claim" role="status">
                    <p>{welcome(turn.cue, locale).text}</p>
                    {index === turns.length - 1 && turn.cue !== "thanks" && (
                      <div className="followups">
                        {welcome(turn.cue, locale).examples.map((prompt) => (
                          <button
                            key={prompt}
                            onClick={() => {
                              setMode("ask");
                              setQuestion(prompt);
                              composer.current?.focus();
                            }}
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {turn.error && (
                  <div className="notice">
                    {turn.error}{" "}
                    {index === turns.length - 1 && (
                      <button
                        type="button"
                        className="text-link"
                        disabled={busy}
                        onClick={() => send(turn.question, true)}
                      >
                        <RotateCcw size={15} />
                        {d.regenerate}
                      </button>
                    )}
                  </div>
                )}
                {turn.answer && (
                  <>
                    <div
                      lang={turn.answer.language}
                      dir={turn.answer.language === "en" ? "ltr" : "rtl"}
                    >
                      {turn.answer.claims.map((claim, claimIndex) => (
                        <div key={claimIndex} className="answer-claim">
                          <p>
                            <Typewriter
                              delay={claimIndex * 320}
                              text={claim.text}
                              animate={
                                motion && animated && index === turns.length - 1
                              }
                            />
                          </p>
                          <div className="citation-tags">
                            {claim.sourceIds.map((sourceId) => {
                              const found = turn.answer?.sources.find(
                                (source) => source.id === sourceId,
                              );
                              return found ? (
                                <button
                                  type="button"
                                  key={sourceId}
                                  aria-haspopup="dialog"
                                  onPointerEnter={() =>
                                    index === turns.length - 1 &&
                                    setFlare(turn.answer!.sources.indexOf(found))
                                  }
                                  onPointerLeave={() => setFlare(-1)}
                                  onClick={() => setPreview(found)}
                                >
                                  <sup>
                                    {turn.answer!.sources.indexOf(found) + 1}
                                  </sup>
                                  {sourceLabel(found, locale)}
                                </button>
                              ) : null;
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {turn.answer.online && (
                      <p className="lookup-state">
                        <Globe2 size={14} />
                        {turn.answer.online.sourceIds.length
                          ? locale === "ur"
                            ? "آن لائن قرآن کے حوالے مقامی متن سے ملائے گئے"
                            : locale === "ar"
                              ? "طوبقت مراجع الويب مع النص المحلي"
                              : "Quran references matched to our library"
                          : locale === "ur"
                            ? "صرف مقامی ماخذ استعمال کیے گئے"
                            : locale === "ar"
                              ? "استُخدمت المصادر المحلية فقط"
                              : "Local sources only · " +
                                (turn.answer.online.state === "unavailable"
                                  ? "online index unavailable"
                                  : "no additional online references used")}
                      </p>
                    )}
                    {!!turn.answer.sources.length && (
                      <>
                        <details className="source-fold">
                          <summary className="chat-source-title">
                            <ShieldCheck size={16} />
                            {d.sources} ({turn.answer.sources.length})
                          </summary>
                          <div className="chat-source-cards">
                            {turn.answer.sources.map((source, number) => (
                              <div
                                key={source.id}
                                id={`source-${index}-${source.id}`}
                              >
                                <div className="source-ribbon">
                                  <span>{number + 1}</span>
                                  <Link href={`/${locale}${source.url}`}>
                                    {sourceLabel(source, locale)}
                                  </Link>
                                  {turn.answer?.online?.sourceIds?.includes(
                                    source.id,
                                  ) &&
                                    source.kind === "quran" && (
                                      <a
                                        href={`https://quran.com/${Number(source.surah)}/${Number(source.ayah)}`}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        {locale === "ur"
                                          ? "قرآن ڈاٹ کام"
                                          : "Quran.com"}{" "}
                                        ↗
                                      </a>
                                    )}
                                </div>
                                <SourceCard source={source} compact />
                              </div>
                            ))}
                          </div>
                        </details>
                      </>
                    )}

                    <div className="answer-actions">
                      <button
                        title={t(
                          "Copy with references",
                          "حوالوں سمیت نقل کریں",
                          "انسخ مع المراجع",
                        )}
                        aria-label={d.copy}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              withReferences(turn.answer!),
                            );
                            toast.success(d.copied);
                          } catch {
                            toast.error(d.tryAgain);
                          }
                        }}
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        aria-label={d.share}
                        onClick={async () => {
                          const text = withReferences(turn.answer!);
                          try {
                            if (navigator.share)
                              await navigator.share({
                                title: "Quran -EXA",
                                text,
                              });
                            else {
                              await navigator.clipboard.writeText(text);
                              toast.success(d.copied);
                            }
                          } catch {}
                        }}
                      >
                        <Share2 size={16} />
                      </button>
                      <button
                        aria-label={d.helpful}
                        onClick={() => feedback(turn.answer!, "helpful")}
                      >
                        <ThumbsUp size={16} />
                      </button>
                      <button
                        aria-label={d.report}
                        onClick={() => setReport(turn.answer!)}
                      >
                        <Flag size={16} />
                      </button>
                      {index === turns.length - 1 && (
                        <button
                          disabled={busy}
                          onClick={() => send(turn.question, true)}
                        >
                          <RotateCcw size={16} />
                          {d.regenerate}
                        </button>
                      )}
                    </div>

                    <div className="followups">
                      {(turn.answer.suggestions || []).map((suggestion) => (
                        <button
                          disabled={busy}
                          key={suggestion}
                          onClick={() => {
                            setQuestion(suggestion);
                            composer.current?.focus();
                          }}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {!turn.error && !!turn.sources?.length && (
                  <p className="source-only">
                    {locale === "ur"
                      ? "متعلقہ اصل ماخذ درج ہیں۔ خودکار وضاحت کی تصدیق نہیں ہو سکی۔"
                      : locale === "ar"
                        ? "هذه نصوص من المصادر مباشرة، مع التفسير الميسّر حيث يتوفر."
                        : "Related passages from the library. I couldn’t verify a generated explanation."}
                  </p>
                )}
                {turn.sources?.map((source) => (
                  <SourceCard
                    key={source.id}
                    source={source}
                    compact={locale !== "ar" && (locale === "en" || !!source.ur)}
                  />
                ))}
                {!turn.error &&
                  !!turn.sources?.length &&
                  index === turns.length - 1 && (
                    <button
                      className="text-link"
                      disabled={busy}
                      onClick={() => send(turn.question, true)}
                    >
                      <RotateCcw size={14} />
                      {d.regenerate}
                    </button>
                  )}
              </div>
            </div>
          ))}
        </div>

        {busy && !turns.at(-1)?.answer && !turns.at(-1)?.error && (
          <div className="chat-loading" role="status">
            <LightSlot place="search" rank={9}>
              <span className="exa-ai" />
            </LightSlot>
            <ThinkingNote />
          </div>
        )}
      </div>
      <div className="composer-wrap">
        {below && !!turns.length && (
          <button
            className="ask-latest"
            aria-label={jumpLabel}
            title={jumpLabel}
            onClick={() => {
              const panel = scroller.current;
              if (panel)
                panel.scrollTo({
                  top: panel.scrollHeight,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                });
            }}
          >
            <ArrowDown size={17} />
          </button>
        )}
        {attached && (
          <div className="attached-context">
            <BookOpen size={16} />
            <bdi>{subject}</bdi>
            <button
              aria-label={d.remove}
              disabled={busy}
              onClick={() => setAttached(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <button
            className="tool-button ref-open"
            type="button"
            aria-label={attachLabel}
            title={attachLabel}
            disabled={busy}
            onClick={() => setPreview("choose")}
          >
            <BookMarked size={18} />
            <span>{t("Verse", "آیت", "آية")}</span>
          </button>
          <button
            className="tool-button mode-open"
            data-special={mode !== "ask"}
            type="button"
            aria-label={optionLabel + " · " + modeNames[mode]}
            title={optionLabel}
            onClick={() => setOptions(true)}
          >
            <SlidersHorizontal size={18} />
            <span>
              {mode === "ask"
                ? t("Settings", "ترتیبات", "الإعدادات")
                : modeNames[mode]}
            </span>
          </button>
          <textarea
            ref={composer}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={1800}
            minLength={2}
            rows={1}
            dir={question ? "auto" : locale === "en" ? "ltr" : "rtl"}
            value={question}
            onChange={(event) => {
              queued.current = "";
              setQuestion(event.target.value);
            }}
            aria-label={d.question}
            placeholder={
              locale === "ur"
                ? "سوال لکھیں…"
                : locale === "ar"
                  ? "اكتب سؤالك…"
                  : "Ask a question…"
            }
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                send();
              }
            }}
          />
          <button
            type="button"
            className="tool-button"
            title={webLabel}
            aria-label={webLabel}
            aria-pressed={online}
            disabled={busy}
            onClick={() => setOnline(!online)}
          >
            <Globe2 size={18} />
            <span>{t("Web", "ویب", "الويب")}</span>
          </button>
          {busy ? (
            <button
              type="button"
              className="send-button"
              aria-label={d.stop}
              onClick={() => abort.current?.abort()}
            >
              <Square size={17} />
            </button>
          ) : (
            <button
              type="submit"
              className="send-button"
              disabled={question.trim().length < 2}
              aria-label={d.send}
            >
              <ArrowUp size={21} />
            </button>
          )}
        </form>
      </div>
      {preview && (
        <ChatReference
          index={chapters}
          preview={preview}
          close={() => setPreview(null)}
          attach={(value) => {
            setAttached(value);
            setPreview(null);
            setMode("ask");
            requestAnimationFrame(() =>
              composer.current?.focus({ preventScroll: true }),
            );
          }}
        />
      )}
      <Dialog open={options} onOpenChange={setOptions}>
        <DialogContent
          className="chat-options studio-options"
          dir={locale === "en" ? "ltr" : "rtl"}
        >
          <DialogHeader>
            <DialogTitle>{optionLabel}</DialogTitle>
          </DialogHeader>
          <fieldset>
            <legend>{d.modes}</legend>
            <div className="mode-board">
              {[
                ["ask", Sparkles],
                ["simple", Feather],
                ["explain", BookOpenText],
                ["find", Search],
                ["hadith", ScrollText],
                ["compare", Scale],
                ["tafsir", BookOpen],
              ].map(([key, Icon]) => {
                const Tool = Icon as typeof Sparkles;
                const k = String(key);
                return (
                  <button
                    type="button"
                    key={k}
                    aria-pressed={mode === k}
                    onClick={() => setMode(k)}
                  >
                    <Tool size={17} />
                    <span>
                      {k === "ask"
                        ? t("Automatic", "خودکار", "تلقائي")
                        : modeNames[k]}
                    </span>
                    {mode === k && <Check size={15} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend>
              <Languages size={17} />
              {d.answerLanguage}
            </legend>
            <div className="answer-langs">
              {languageOptions(locale).map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  aria-pressed={prefs.aiLanguage === opt.value}
                  onClick={() =>
                    setPrefs({
                      ...prefs,
                      aiLanguage: opt.value as typeof prefs.aiLanguage,
                    })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            className="option-toggle"
            aria-pressed={online}
            disabled={busy}
            onClick={() => setOnline(!online)}
          >
            <Globe2 size={18} />
            <span>
              {webLabel}
              <small>
                {t(
                  "Selected Quran topics",
                  "منتخب قرآنی موضوعات",
                  "موضوعات قرآنية محددة",
                )}
              </small>
            </span>
            <i />
          </button>
          <button
            type="button"
            className="option-toggle"
            aria-pressed={motion}
            onClick={() => {
              setMotion(!motion);
              try {
                localStorage.setItem(
                  "quranexa:animate-answers",
                  motion ? "off" : "on",
                );
              } catch {}
            }}
          >
            <Sparkles size={18} />
            {t("Animate answers", "جواب کی حرکت", "حركة الإجابات")}
            <i />
          </button>
          <button
            type="button"
            className="button primary"
            onClick={() => setOptions(false)}
          >
            {t("Done", "مکمل", "تم")}
            <Check size={16} />
          </button>
          <p className="composer-note">
            <ShieldCheck size={13} />
            <bdi>
              {locale === "ur" ? "اورونکس انٹیلیجنس" : "Auronix Intelligence"}
            </bdi>
            <span>{d.sourceNote}</span>
          </p>
          {!signedIn && (
            <div className="guest-chat-note">
              <p>{d.guestChatNote}</p>
              <p>
                {remaining === null
                  ? d.guestQuota
                  : `${remaining.toLocaleString(locale)} / 10 ${d.messagesLeft}`}
              </p>
              <Link className="text-link" href={`/${locale}/login`}>
                {locale === "ur"
                  ? "کھاتے کے ساتھ ہم آہنگ کریں"
                  : locale === "ar"
                    ? "سجّل الدخول للمزامنة"
                    : "Sign in to sync across devices"}
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!report} onOpenChange={() => setReport(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{d.reportTitle}</DialogTitle>
          </DialogHeader>
          <Choice
            label={d.reportReasons}
            value={reason}
            onChange={setReason}
            options={[
              {
                value: "citation",
                label: locale === "ur" ? "حوالہ" : "Citation",
              },
              { value: "translation", label: d.translation },
              { value: "explanation", label: d.explanation },
              {
                value: "other",
                label:
                  locale === "ur" ? "دیگر" : locale === "ar" ? "أخرى" : "Other",
              },
            ]}
          />
          <textarea
            maxLength={1500}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder={d.reportDetails}
          />
          <button
            className="button primary"
            disabled={reportBusy}
            onClick={async () => {
              if (!report) return;
              setReportBusy(true);
              await feedback(report, "report");
              setReportBusy(false);
            }}
          >
            {reportBusy ? <LoaderCircle className="spin" size={16} /> : null}
            {d.submit}
          </button>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!rename}
        onOpenChange={() => {
          renameTarget.current = "";
          setRename(null);
        }}
      >
        <DialogContent
          className="name-dialog"
          dir={locale === "en" ? "ltr" : "rtl"}
        >
          <DialogHeader>
            <DialogTitle>{d.rename}</DialogTitle>
          </DialogHeader>
          <input
            dir="auto"
            aria-label={d.rename}
            maxLength={65}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
          />
          <button
            type="button"
            className="button secondary"
            disabled={naming}
            onClick={async () => {
              const topic =
                rename?.value?.turns?.find((turn: Turn) => !turn.cue)
                  ?.question || rename?.value?.firstQuestion;
              if (!topic) return;
              setNaming(true);
              try {
                const suggested = await makeTitle(topic);
                if (renameTarget.current === rename?.id) setNewName(suggested);
              } finally {
                setNaming(false);
              }
            }}
          >
            {naming ? (
              <LoaderCircle size={16} className="spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {t("Suggest a title", "عنوان تجویز کریں", "اقتراح عنوان")}
          </button>
          <button
            className="button primary"
            disabled={naming || !newName.trim() || busy}
            onClick={async () => {
              if (!rename) return;
              const custom = { title: newName.trim(), titleKind: "manual" };
              const target = rename;
              writes.current = writes.current.then(async () => {
                const latest = latestItems.current.find(
                  (x) => x.id === target.id,
                );
                if (!latest) return;
                if (
                  await save(target.id, "chat", {
                    ...latest.value,
                    ...custom,
                    updatedAt: Date.now(),
                  })
                )
                  names.current.set(target.id, custom);
              });
              await writes.current;
              setRename(null);
            }}
          >
            {d.save}
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
