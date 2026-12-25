import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, X, Send, ArrowRight } from "lucide-react";
import { answerQuestion, type ChatResult } from "@/lib/chat-search";
import { track } from "@/lib/engagement";

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "bot"; text: string }
  | { id: number; role: "bot"; result: ChatResult };

const GREETING: Message = {
  id: 0,
  role: "bot",
  text:
    "Hi, I'm Miki! Ask me a health question and I'll find the answer from our published articles. " +
    "Please don't share personal medical details.",
};

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [thinking, setThinking] = useState(false);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const asked = useRef(false);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, open, thinking]);

  // Clear any pending reply timer if the component unmounts.
  useEffect(() => () => clearTimeout(timer.current), []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (!text || thinking) return;
    const result = answerQuestion(text);
    // Aggregate events only: never the question, answer or article slug.
    if (!asked.current) {
      asked.current = true;
      track("chatbot_first_question");
    }
    track("chatbot_answer", {
      outcome:
        result.kind === "empty" ? "no_match" : result.kind === "greeting" ? "greeting" : "answered",
    });
    setMessages((prev) => [...prev, { id: nextId.current++, role: "user", text }]);
    setQuery("");
    // Hold the reply briefly so Miki feels like it's considering the question
    // rather than answering instantly. Scales gently with question length.
    setThinking(true);
    timer.current = setTimeout(
      () => {
        setMessages((prev) => [...prev, { id: nextId.current++, role: "bot", result }]);
        setThinking(false);
      },
      600 + Math.min(text.length * 18, 900),
    );
  }

  return (
    <>
      <button
        type="button"
        className="chatbot-launcher"
        aria-label={open ? "Close chat with Miki" : "Open chat with Miki"}
        aria-expanded={open}
        onClick={() => {
          if (!open) track("chatbot_open");
          setOpen((v) => !v);
        }}
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {open && (
        <section className="chatbot-panel" role="dialog" aria-label="Chat with Miki">
          <header className="chatbot-header">
            <div>
              <strong>Ask Miki</strong>
              <span>Answers from our published articles</span>
            </div>
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </header>

          <div className="chatbot-log" ref={logRef} aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`chatbot-msg chatbot-msg-${m.role}`}>
                {"result" in m ? <BotResult result={m.result} /> : <p>{m.text}</p>}
              </div>
            ))}
            {thinking && (
              <div
                className="chatbot-msg chatbot-msg-bot chatbot-typing"
                aria-label="Miki is typing"
              >
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form className="chatbot-input" onSubmit={submit}>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a health question…"
              aria-label="Ask a health question"
            />
            <button type="submit" aria-label="Send">
              <Send size={18} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

function BotResult({ result }: { result: ChatResult }) {
  if (result.kind === "greeting") {
    return (
      <p>
        Hello! I search HealthAnswerHub&rsquo;s published articles. Ask me about a symptom,
        condition, test or treatment &mdash; for example, &ldquo;symptoms of fatty liver&rdquo; or
        &ldquo;how much sugar per day&rdquo;.
      </p>
    );
  }
  if (result.kind === "empty") {
    return (
      <>
        <p>
          I couldn&rsquo;t find a published article matching that
          {result.query ? ` for “${result.query}”` : ""}. Try rephrasing, or browse our topics.
        </p>
        <div className="chatbot-related">
          <Link
            to="/conditions"
            onClick={() => track("chatbot_article_click", { link: "explore" })}
          >
            Explore health topics <ArrowRight size={14} />
          </Link>
          <Link
            to="/search"
            search={{ q: result.query, category: "all" }}
            onClick={() => track("chatbot_article_click", { link: "search" })}
          >
            Full search <ArrowRight size={14} />
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <p>{result.answer}</p>
      <Link
        className="chatbot-source"
        to="/blog/$slug"
        params={{ slug: result.source.slug }}
        onClick={() => track("chatbot_article_click", { link: "source" })}
      >
        {result.source.heading
          ? `${result.source.title} — ${result.source.heading}`
          : result.source.title}
        <ArrowRight size={14} />
      </Link>
      {result.related.length > 0 && (
        <div className="chatbot-related">
          <span className="chatbot-related-label">Related:</span>
          {result.related.map((r) => (
            <Link
              key={r.slug}
              to="/blog/$slug"
              params={{ slug: r.slug }}
              onClick={() => track("chatbot_article_click", { link: "related" })}
            >
              {r.title}
            </Link>
          ))}
        </div>
      )}
      <p className="chatbot-disclaimer">
        General information, not medical advice. Always consult a qualified healthcare professional.
      </p>
    </>
  );
}
