import { useEffect, useEffectEvent, useRef, useState } from "react";
import { pickStory } from "../data/stories.js";
import { onDuck } from "../lib/duckBus.js";
import { localReply } from "../lib/localBot.js";
import { play } from "../lib/sound.js";
import CloudDuck from "./CloudDuck.jsx";
import DocLink from "./DocLink.jsx";
import { useDuck } from "./DuckContext.jsx";
import TypedText from "./TypedText.jsx";

const GREETING = {
  role: "assistant",
  content: "Quack. I am CloudDuck, your DevOps rubber duck. I explain the current screen, help you reason through missions, and refuse to judge the command history. Ask for a story and I will tell you about an outage I survived.",
};

async function askServer(messages, screen) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: messages.slice(-10),
      context: {
        title: screen.title,
        summary: screen.summary,
        concepts: screen.concepts,
      },
    }),
  });
  if (!response.ok) throw new Error(`Chat failed: ${response.status}`);
  const data = await response.json();
  if (typeof data.reply !== "string" || !data.reply) throw new Error("Empty reply");
  return data.reply;
}

export default function Chat() {
  const { screen } = useDuck();
  const [open, setOpen] = useState(false);
  const [bubble, setBubble] = useState(true);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [reaction, setReaction] = useState(null);
  const [tale, setTale] = useState(null);
  const endRef = useRef(null);
  const lastScreen = useRef(screen.id);
  const recentRef = useRef([]);
  const mood = reaction ?? (!open && bubble ? "talk" : "idle");
  const onStoryRequest = useEffectEvent(() => startStory());
  useEffect(() => {
    let timer;
    const unsubscribe = onDuck((event) => {
      if (event.type === "story") {
        onStoryRequest();
        return;
      }
      const next = { correct: "happy", wrong: "sad", party: "party", happy: "happy", sad: "sad" }[event.type];
      if (!next) return;
      clearTimeout(timer);
      setReaction(next);
      timer = setTimeout(() => setReaction(null), 1800);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, open]);

  useEffect(() => {
    if (lastScreen.current !== screen.id) {
      lastScreen.current = screen.id;
      setBubble(true);
    }
  }, [screen.id]);

  async function sendText(raw) {
    const text = raw.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user", content: text.slice(0, 1000) }];
    setMessages(next);
    setTale(null);
    setInput("");
    setBusy(true);
    let reply;
    try {
      reply = await askServer(next.filter((message) => message !== GREETING), screen);
    } catch {
      reply = localReply(text, screen);
    }
    setMessages([...next, { role: "assistant", content: reply }]);
    setBusy(false);
  }

  function submit(event) {
    event.preventDefault();
    void sendText(input);
  }

  function startStory() {
    const story = pickStory(screen, recentRef.current);
    recentRef.current = [...recentRef.current, story.id].slice(-5);
    setTale({ story, page: 0 });
    setOpen(true);
    setBubble(false);
  }
  function nextPage() {
    play("page");
    setTale((current) => ({ ...current, page: current.page + 1 }));
  }
  function quick(text) {
    setOpen(true);
    setBubble(false);
    void sendText(text);
  }

  return (
    <aside className={`duck-guide ${open ? "open" : ""}`} aria-label="Duck learning assistant">
      {!open && bubble && (
        <div key={`bubble-${screen.id}`} className="duck-bubble speaking" role="status">
          <button className="bubble-close" onClick={() => setBubble(false)} aria-label="Dismiss Duck explanation">
            ×
          </button>
          <span className="duck-quack" aria-hidden="true">Quack, operator.</span>
          <strong>{screen.title}</strong>
          <p>{screen.summary}</p>
          <div className="bubble-actions">
            <button className="text-button" onClick={() => quick("Explain this screen")}>Explain it</button>
            <button className="text-button" onClick={() => startStory()}>Tell me a story</button>
          </div>
        </div>
      )}

      {open && (
        <section className="chat" aria-label="Chat with the Duck">
          <div className="chat-head">
            <div className="chat-identity">
              <CloudDuck size={32} mood={busy ? "think" : mood} />
              <span>
                <strong>CloudDuck</strong>
                <small>{busy ? "Thinking out loud..." : screen.title}</small>
              </span>
            </div>
            <button className="btn small" onClick={() => setOpen(false)} aria-label="Minimize chat">
              Minimize
            </button>
          </div>
          <div className="chat-quick" aria-label="Quick questions">
            <button onClick={() => void sendText("Explain this screen")}>Explain screen</button>
            <button onClick={() => void sendText("What should I learn here?")}>Learning goal</button>
            <button onClick={() => void sendText("I am stuck. Give me a conceptual hint, not the answer.")}>Hint</button>
            <button onClick={() => startStory()}>Story</button>
          </div>
          {tale ? (
            <section className="duck-story" aria-label="CloudDuck story">
              <h3>{tale.story.title}</h3>
              <p className="duck-story-page">
                <TypedText text={tale.story.pages[tale.page]} />
              </p>
              <p className="duck-story-count">
                Page {tale.page + 1} of {tale.story.pages.length}
              </p>
              {tale.page + 1 < tale.story.pages.length ? (
                <div className="duck-story-actions">
                  <button className="btn primary small" onClick={nextPage}>
                    Next page
                  </button>
                </div>
              ) : (
                <>
                  <p className="duck-story-moral">
                    <strong>Moral:</strong> {tale.story.moral}
                  </p>
                  <DocLink href={tale.story.doc} />
                  <div className="duck-story-actions">
                    <button className="btn primary small" onClick={() => startStory()}>
                      Another story
                    </button>
                    <button className="btn small" onClick={() => setTale(null)}>
                      Back to chat
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : (
            <div className="chat-log" aria-live="polite">
              {messages.map((message, index) => (
                <p key={index} className={`msg ${message.role}`}>
                  {message.content}
                </p>
              ))}
              {busy && <p className="msg assistant">Thinking... quiet quack...</p>}
              <div ref={endRef} />
            </div>
          )}
          <form className="chat-form" onSubmit={submit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask the Duck..."
              maxLength={1000}
              aria-label="Your message"
            />
            <button className="btn primary" disabled={busy || !input.trim()}>
              Send
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          key={`avatar-${screen.id}`}
          className={`duck-avatar ${bubble ? "speaking" : ""}`}
          onClick={() => {
            play("quack");
            setOpen(true);
            setBubble(false);
          }}
          aria-label="Open the Duck assistant"
        >
          <CloudDuck mood={mood} />
          <span className="duck-label">CloudDuck</span>
        </button>
      )}
    </aside>
  );
}
