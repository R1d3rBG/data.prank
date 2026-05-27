import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Car,
  Check,
  ChevronLeft,
  Clock,
  Flower2,
  Heart,
  Laugh,
  PartyPopper,
  Pizza,
  Sparkles,
  Utensils
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const steps = ["ask", "reaction", "when", "food", "final"];
const dateOptions = ["Tonight", "Friday", "Saturday", "Sunday", "Surprise me"];
const timeOptions = ["6:00 PM", "6:30 PM", "7:00 PM", "8:00 PM"];
const foodOptions = ["Pizza", "Sushi", "Burgers", "Pasta", "Tacos", "Shkembe chorba"];

const spring = { type: "spring", stiffness: 760, damping: 26, mass: 0.45 };
const noButtonTransition = { type: "tween", duration: 0 };
const assetPath = (path) => `${import.meta.env.BASE_URL}${path}`;
const encodeForm = (data) => new URLSearchParams(data).toString();

function rectsOverlap(a, b) {
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}

function overlaps(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function distanceFromPointToBox(point, box) {
  const dx = Math.max(box.x - point.x, 0, point.x - (box.x + box.width));
  const dy = Math.max(box.y - point.y, 0, point.y - (box.y + box.height));

  return Math.hypot(dx, dy);
}

function pickNextPosition(bounds, currentPosition, cursor, forbiddenArea) {
  const margin = 14;
  const width = 136;
  const height = 56;
  const maxX = Math.max(margin, bounds.width - width - margin);
  const maxY = Math.max(margin, bounds.height - height - margin);
  const clampX = (value) => Math.min(maxX, Math.max(margin, value));
  const clampY = (value) => Math.min(maxY, Math.max(margin, value));
  let next = currentPosition;
  let fallbackNext = currentPosition;
  let bestScore = -Infinity;
  let fallbackScore = -Infinity;
  const yesGap = 42;
  const candidates = [];

  for (const xRatio of [0.05, 0.18, 0.34, 0.5, 0.66, 0.82, 0.95]) {
    for (const yRatio of [0.05, 0.18, 0.34, 0.5, 0.66, 0.82, 0.95]) {
      candidates.push({
        x: clampX(bounds.width * xRatio - width / 2),
        y: clampY(bounds.height * yRatio - height / 2)
      });
    }
  }

  if (forbiddenArea) {
    candidates.push(
      {
        x: clampX(forbiddenArea.x + forbiddenArea.width + yesGap),
        y: clampY(forbiddenArea.y + forbiddenArea.height / 2 - height / 2)
      },
      {
        x: clampX(forbiddenArea.x - width - yesGap),
        y: clampY(forbiddenArea.y + forbiddenArea.height / 2 - height / 2)
      },
      {
        x: clampX(forbiddenArea.x + forbiddenArea.width / 2 - width / 2),
        y: clampY(forbiddenArea.y + forbiddenArea.height + yesGap)
      },
      {
        x: clampX(forbiddenArea.x + forbiddenArea.width / 2 - width / 2),
        y: clampY(forbiddenArea.y - height - yesGap)
      }
    );
  }

  for (const candidate of candidates) {
    const candidateBox = { ...candidate, width, height };

    if (forbiddenArea && overlaps(candidateBox, forbiddenArea)) {
      continue;
    }

    const candidateCenterX = candidate.x + width / 2;
    const candidateCenterY = candidate.y + height / 2;
    const cursorDistance = cursor
      ? Math.hypot(candidateCenterX - cursor.x, candidateCenterY - cursor.y)
      : 0;
    const jumpDistance = Math.hypot(candidate.x - currentPosition.x, candidate.y - currentPosition.y);
    const score = cursorDistance * 4 + jumpDistance;

    if (score > fallbackScore) {
      fallbackScore = score;
      fallbackNext = candidate;
    }

    if (cursor && distanceFromPointToBox(cursor, candidateBox) < 150) {
      continue;
    }

    if (score > bestScore) {
      bestScore = score;
      next = candidate;
    }
  }

  return bestScore === -Infinity ? fallbackNext : next;
}

function pickCirclePosition(bounds, yesBox, currentPosition, cursor) {
  const margin = 14;
  const width = 136;
  const height = 56;
  const maxX = Math.max(margin, bounds.width - width - margin);
  const maxY = Math.max(margin, bounds.height - height - margin);
  const clampX = (value) => Math.min(maxX, Math.max(margin, value));
  const clampY = (value) => Math.min(maxY, Math.max(margin, value));
  const centerX = yesBox.x + yesBox.width / 2;
  const centerY = yesBox.y + yesBox.height / 2;
  const radius = Math.min(
    Math.max(190, bounds.width * 0.42),
    Math.max(165, bounds.height * 0.82)
  );
  let best = currentPosition;
  let bestScore = -Infinity;

  for (let index = 0; index < 14; index += 1) {
    const angle = (Math.PI * 2 * index) / 14;
    const candidate = {
      x: clampX(centerX + Math.cos(angle) * radius - width / 2),
      y: clampY(centerY + Math.sin(angle) * radius * 0.72 - height / 2)
    };
    const candidateBox = { ...candidate, width, height };
    const yesPadding = {
      x: yesBox.x - 28,
      y: yesBox.y - 18,
      width: yesBox.width + 56,
      height: yesBox.height + 36
    };

    if (overlaps(candidateBox, yesPadding)) continue;
    if (cursor && distanceFromPointToBox(cursor, candidateBox) < 185) continue;

    const jumpDistance = Math.hypot(candidate.x - currentPosition.x, candidate.y - currentPosition.y);
    const cursorDistance = cursor
      ? Math.hypot(candidate.x + width / 2 - cursor.x, candidate.y + height / 2 - cursor.y)
      : 0;
    const score = jumpDistance * 2 + cursorDistance;

    if (jumpDistance < 165) continue;

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  if (bestScore === -Infinity) {
    return pickNextPosition(bounds, currentPosition, cursor, {
      x: yesBox.x - 28,
      y: yesBox.y - 18,
      width: yesBox.width + 56,
      height: yesBox.height + 36
    });
  }

  return best;
}

function App() {
  const buttonZoneRef = useRef(null);
  const questionCardRef = useRef(null);
  const yesButtonRef = useRef(null);
  const noButtonRef = useRef(null);
  const lastPointerRef = useRef(null);
  const submittedResultRef = useRef(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [noPosition, setNoPosition] = useState({ x: 0, y: 0 });
  const [noEscapes, setNoEscapes] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [lastPhotoFailed, setLastPhotoFailed] = useState(false);
  const [choices, setChoices] = useState({
    date: dateOptions[0],
    time: timeOptions[0],
    food: foodOptions[0]
  });

  const step = steps[stepIndex];

  const noCopy = useMemo(() => {
    if (noEscapes < 2) return "No";
    if (noEscapes < 5) return "Nope";
    if (noEscapes < 8) return "Too slow";
    return "Still no";
  }, [noEscapes]);

  const getProtectedYesArea = useCallback((zoneRect) => {
    const yesButton = yesButtonRef.current;
    const yesRect = yesButton?.getBoundingClientRect();

    if (!yesRect) return null;

    return {
      x: yesRect.left - zoneRect.left - 16,
      y: yesRect.top - zoneRect.top - 12,
      width: yesRect.width + 32,
      height: yesRect.height + 24
    };
  }, []);

  const getCursorInZone = (event, zoneRect) => {
    const point = event?.touches?.[0] ?? event;

    if (typeof point?.clientX !== "number" || typeof point?.clientY !== "number") {
      return null;
    }

    return { x: point.clientX - zoneRect.left, y: point.clientY - zoneRect.top };
  };

  const moveNoButton = useCallback((event) => {
    const buttonZone = buttonZoneRef.current;
    if (!buttonZone) return;

    const zoneRect = buttonZone.getBoundingClientRect();
    const cursor = getCursorInZone(event, zoneRect);
    const yesRect = yesButtonRef.current?.getBoundingClientRect();
    const yesBox = yesRect
      ? {
          x: yesRect.left - zoneRect.left,
          y: yesRect.top - zoneRect.top,
          width: yesRect.width,
          height: yesRect.height
        }
      : null;

    setNoEscapes((count) => count + 1);
    setNoPosition((current) =>
      yesBox
        ? pickCirclePosition(zoneRect, yesBox, current, cursor)
        : pickNextPosition(zoneRect, current, cursor, getProtectedYesArea(zoneRect))
    );
  }, [getProtectedYesArea]);

  const placeNoNearYes = useCallback(() => {
    const buttonZone = buttonZoneRef.current;
    const yesButton = yesButtonRef.current;
    const noButton = noButtonRef.current;

    if (!buttonZone || !yesButton) return;

    const zoneRect = buttonZone.getBoundingClientRect();
    const yesRect = yesButton.getBoundingClientRect();
    const noWidth = noButton?.getBoundingClientRect().width || 136;
    const noHeight = noButton?.getBoundingClientRect().height || 56;
    const gap = 24;

    const x = Math.min(
      zoneRect.width - noWidth - 14,
      Math.max(14, yesRect.right - zoneRect.left + gap)
    );
    const y = Math.min(
      zoneRect.height - noHeight - 14,
      Math.max(14, yesRect.top - zoneRect.top)
    );

    setNoPosition({ x, y });
  }, []);

  const keepNoAwayFromYes = useCallback(() => {
    const buttonZone = buttonZoneRef.current;
    const yesButton = yesButtonRef.current;
    const noButton = noButtonRef.current;

    if (!buttonZone || !yesButton || !noButton) return;

    const yesRect = yesButton.getBoundingClientRect();
    const noRect = noButton.getBoundingClientRect();

    if (!rectsOverlap(yesRect, noRect)) return;

    const zoneRect = buttonZone.getBoundingClientRect();
    const width = noRect.width || 136;
    const height = noRect.height || 56;
    const margin = 14;
    const gap = 24;

    setNoPosition({
      x: Math.min(
        zoneRect.width - width - margin,
        Math.max(margin, yesRect.right - zoneRect.left + gap)
      ),
      y: Math.min(
        zoneRect.height - height - margin,
        Math.max(margin, yesRect.top - zoneRect.top)
      )
    });
  }, []);

  const escapeIfPointerIsClose = useCallback(() => {
    if (step !== "ask") return;

    const noButton = noButtonRef.current;
    const pointer = lastPointerRef.current;
    if (!noButton || !pointer) return;

    const rect = noButton.getBoundingClientRect();
    const box = {
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height
    };

    if (distanceFromPointToBox({ x: pointer.clientX, y: pointer.clientY }, box) < 220) {
      moveNoButton(pointer);
    }
  }, [moveNoButton, step]);

  useEffect(() => {
    if (step !== "ask") return;

    const buttonZone = buttonZoneRef.current;
    if (!buttonZone) return;

    placeNoNearYes();
    window.setTimeout(placeNoNearYes, 50);
  }, [placeNoNearYes, step]);

  useEffect(() => {
    if (step !== "ask") return undefined;

    const timer = window.setInterval(escapeIfPointerIsClose, 40);
    return () => window.clearInterval(timer);
  }, [escapeIfPointerIsClose, step]);

  useEffect(() => {
    if (step !== "ask") return undefined;

    const timer = window.setInterval(keepNoAwayFromYes, 16);
    return () => window.clearInterval(timer);
  }, [keepNoAwayFromYes, step]);

  useEffect(() => {
    if (step !== "final" || submittedResultRef.current) return;

    submittedResultRef.current = true;

    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: encodeForm({
        "form-name": "date-results",
        date: choices.date,
        time: choices.time,
        food: choices.food,
        submittedAt: new Date().toISOString()
      })
    }).catch(() => {
      submittedResultRef.current = false;
    });
  }, [choices, step]);

  const handleButtonZoneMove = (event) => {
    const noButton = noButtonRef.current;
    if (!noButton) return;

    const rect = noButton.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);

    if (distance < 280) moveNoButton(event);
  };

  const handlePageMove = (event) => {
    if (step !== "ask") return;

    lastPointerRef.current = { clientX: event.clientX, clientY: event.clientY };

    const noButton = noButtonRef.current;
    if (!noButton) return;

    const rect = noButton.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);

    if (distance < 340) moveNoButton(event);
  };

  const next = () => setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  const back = () => setStepIndex((current) => Math.max(current - 1, 0));

  const reset = () => {
    submittedResultRef.current = false;
    setStepIndex(0);
    setNoPosition({ x: 0, y: 0 });
    setNoEscapes(0);
  };

  return (
    <main
      onPointerMoveCapture={handlePageMove}
      className="min-h-screen overflow-hidden px-4 py-5 text-rose-950 sm:px-6 lg:px-8"
    >
      <FloatingDecor />

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-2.5rem)] w-full max-w-5xl flex-col">
        <header className="flex items-center justify-between py-2">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-white/80 shadow-sm">
              <Heart className="size-6 fill-pink-400 text-pink-500" />
            </span>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-pink-500">
                very serious question
              </p>
              <h1 className="text-xl font-black text-rose-950 sm:text-2xl">
                Tiny Date Committee
              </h1>
            </div>
          </div>

          {stepIndex > 0 && step !== "final" && (
            <button
              type="button"
              onClick={back}
              className="inline-flex size-11 items-center justify-center rounded-full bg-white/80 text-rose-700 shadow-sm transition hover:bg-white hover:text-rose-950 focus:outline-none focus:ring-4 focus:ring-pink-200"
              aria-label="Go back"
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
        </header>

        <div
          ref={questionCardRef}
          className="relative grid flex-1 place-items-center overflow-hidden rounded-[2rem] border border-white/80 bg-pink-50/70 p-5 shadow-glow backdrop-blur sm:p-8"
        >
          <div className="absolute left-6 top-6 hidden items-center gap-2 rounded-full bg-white/75 px-3 py-2 text-sm font-black text-pink-600 shadow-sm sm:flex">
            <Flower2 className="size-4" />
            please answer correctly
          </div>

          <AnimatePresence mode="wait">
            {step === "ask" && (
              <Screen key="ask" className="max-w-2xl text-center">
                <motion.div
                  animate={{ rotate: [0, -3, 3, 0], scale: [1, 1.04, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 0.8 }}
                  className="mx-auto mb-7 grid size-32 place-items-center overflow-hidden rounded-full border-4 border-white bg-pink-100 text-pink-500 shadow-xl shadow-pink-500/20 sm:size-36"
                >
                  {photoFailed ? (
                    <Heart className="size-14 fill-current" />
                  ) : (
                    <img
                      src={assetPath("first-page-photo.jpg")}
                      alt="Smiling date invitation portrait"
                      onError={() => setPhotoFailed(true)}
                      className="size-full object-cover"
                    />
                  )}
                </motion.div>

                <p className="mb-3 text-sm font-black uppercase tracking-[0.2em] text-fuchsia-500">
                  one-question interview
                </p>
                <h2 className="text-balance text-4xl font-black tracking-tight text-rose-950 sm:text-6xl">
                  Will you go on a date with me?
                </h2>
                <p className="mx-auto mt-5 max-w-xl text-pretty text-base font-semibold leading-7 text-rose-700/80 sm:text-lg">
                  There are two answers, but only one has been emotionally optimized.
                </p>

                <div
                  ref={buttonZoneRef}
                  onMouseMove={handleButtonZoneMove}
                  className="relative mx-auto mt-9 h-44 w-full max-w-lg"
                >
                  <div className="absolute left-8 top-4 z-30 sm:left-20">
                    <button
                      ref={yesButtonRef}
                      type="button"
                      onClick={next}
                      className="relative z-20 inline-flex items-center gap-2 rounded-full bg-pink-500 px-8 py-4 text-base font-black uppercase text-white shadow-xl shadow-pink-500/25 transition hover:-translate-y-0.5 hover:bg-rose-500 focus:outline-none focus:ring-4 focus:ring-pink-200"
                    >
                      <Check className="size-5" />
                      YES
                    </button>
                  </div>

                  <motion.button
                    ref={noButtonRef}
                    type="button"
                    animate={noPosition}
                    transition={noButtonTransition}
                    onMouseEnter={moveNoButton}
                    onMouseMove={moveNoButton}
                    onFocus={() => moveNoButton()}
                    onTouchStart={(event) => {
                      event.preventDefault();
                      moveNoButton(event);
                    }}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      moveNoButton(event);
                    }}
                    onClick={(event) => {
                      event.preventDefault();
                      moveNoButton(event);
                    }}
                    tabIndex={-1}
                    aria-disabled="true"
                    className="absolute left-0 top-0 z-20 inline-flex min-w-32 items-center justify-center gap-2 rounded-full border border-pink-100 bg-white px-7 py-4 text-base font-black text-rose-700 shadow-lg transition focus:outline-none focus:ring-4 focus:ring-fuchsia-200"
                  >
                    <span>{noCopy}</span>
                    {noEscapes >= 8 && <Laugh className="size-4" />}
                  </motion.button>
                </div>
              </Screen>
            )}

            {step === "reaction" && (
              <Screen key="reaction" className="max-w-2xl text-center">
                <motion.div
                  initial={{ scale: 0.4, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={spring}
                  className="mx-auto mb-7 grid size-24 place-items-center rounded-full bg-white text-pink-500 shadow-sm"
                >
                  <PartyPopper className="size-12" />
                </motion.div>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-fuchsia-500">
                  system overload
                </p>
                <h2 className="mt-2 text-balance text-4xl font-black tracking-tight text-rose-950 sm:text-6xl">
                  WAIT YOU ACTUALLY SAID YES??
                </h2>
                <p className="mx-auto mt-5 max-w-xl text-pretty text-base font-semibold leading-7 text-rose-700/80 sm:text-lg">
                  Okay. Deep breaths. I definitely prepared for this and am not
                  sprinting in circles internally.
                </p>
                <PrimaryButton onClick={next}>Proceed to snacks and questionable decisions</PrimaryButton>
              </Screen>
            )}

            {step === "when" && (
              <Screen key="when" className="w-full max-w-3xl">
                <StepTitle
                  eyebrow="calendar negotiations"
                  title="Pick the date and time."
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <ChoiceGroup
                    icon={CalendarDays}
                    label="Date"
                    value={choices.date}
                    options={dateOptions}
                    onChange={(value) => setChoices((current) => ({ ...current, date: value }))}
                  />
                  <ChoiceGroup
                    icon={Clock}
                    label="Time"
                    value={choices.time}
                    options={timeOptions}
                    onChange={(value) => setChoices((current) => ({ ...current, time: value }))}
                  />
                </div>
                <PrimaryButton onClick={next}>Choose food</PrimaryButton>
              </Screen>
            )}

            {step === "food" && (
              <Screen key="food" className="w-full max-w-3xl">
                <StepTitle eyebrow="important research" title="What are we eating?" />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {foodOptions.map((food) => (
                    <button
                      key={food}
                      type="button"
                      onClick={() => setChoices((current) => ({ ...current, food }))}
                      className={`flex min-h-24 items-center justify-center rounded-3xl border px-4 text-center text-lg font-black transition focus:outline-none focus:ring-4 focus:ring-pink-200 ${
                        choices.food === food
                          ? "border-pink-400 bg-pink-500 text-white shadow-xl shadow-pink-500/20"
                          : "border-white bg-white/85 text-rose-800 shadow-sm hover:border-pink-200 hover:bg-pink-100"
                      }`}
                    >
                      {food}
                    </button>
                  ))}
                </div>
                <PrimaryButton onClick={next}>Finalize the romance</PrimaryButton>
              </Screen>
            )}

            {step === "final" && (
              <Screen key="final" className="w-full max-w-2xl text-center">
                <div className="mx-auto mb-7 grid size-32 place-items-center overflow-hidden rounded-full border-4 border-white bg-white text-pink-500 shadow-xl shadow-pink-500/20 sm:size-36">
                  {lastPhotoFailed ? (
                    <Sparkles className="size-12" />
                  ) : (
                    <img
                      src={assetPath("last-page-photo.jpg")}
                      alt="Final date confirmation portrait"
                      onError={() => setLastPhotoFailed(true)}
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <h2 className="inline-flex flex-wrap items-center justify-center gap-x-3 text-balance text-3xl font-black tracking-tight text-rose-950 sm:text-5xl">
                  <span>
                    glad you didn&apos;t say no. be ready by {choices.time}, I&apos;m coming to get you
                  </span>
                  <Car className="size-8 text-pink-500 sm:size-11" />
                </h2>
                <div className="mx-auto mt-8 grid max-w-lg gap-3 rounded-3xl bg-white/85 p-5 text-left shadow-sm">
                  <SummaryRow label="Date" value={choices.date} />
                  <SummaryRow label="Time" value={choices.time} />
                  <SummaryRow label="Food" value={choices.food} />
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-rose-950 px-7 py-4 text-base font-black text-white shadow-xl shadow-rose-950/20 transition hover:-translate-y-0.5 hover:bg-pink-600 focus:outline-none focus:ring-4 focus:ring-pink-200"
                >
                  <Heart className="size-5 fill-current" />
                  Start over
                </button>
              </Screen>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}

function FloatingDecor() {
  const items = [
    { icon: Heart, x: "8%", y: "18%", delay: 0, size: "size-6" },
    { icon: Flower2, x: "88%", y: "16%", delay: 0.3, size: "size-8" },
    { icon: Heart, x: "78%", y: "78%", delay: 0.7, size: "size-7" },
    { icon: Flower2, x: "14%", y: "82%", delay: 1, size: "size-6" },
    { icon: Pizza, x: "91%", y: "55%", delay: 1.2, size: "size-6" }
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0">
      {items.map(({ icon: Icon, x, y, delay, size }) => (
        <motion.div
          key={`${x}-${y}`}
          className="absolute text-pink-300/70"
          style={{ left: x, top: y }}
          animate={{ y: [0, -18, 0], rotate: [0, 8, -8, 0] }}
          transition={{ duration: 4, delay, repeat: Infinity, ease: "easeInOut" }}
        >
          <Icon className={size} fill="currentColor" />
        </motion.div>
      ))}
    </div>
  );
}

function Screen({ className, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.98 }}
      transition={spring}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function StepTitle({ eyebrow, title }) {
  return (
    <div className="mb-7 text-center">
      <p className="text-sm font-black uppercase tracking-[0.2em] text-fuchsia-500">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-3xl font-black tracking-tight text-rose-950 sm:text-5xl">
        {title}
      </h2>
    </div>
  );
}

function PrimaryButton({ children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-pink-500 px-6 py-4 text-base font-black text-white shadow-xl shadow-pink-500/25 transition hover:-translate-y-0.5 hover:bg-rose-500 focus:outline-none focus:ring-4 focus:ring-pink-200 sm:text-lg"
    >
      <PartyPopper className="size-5" />
      {children}
    </button>
  );
}

function ChoiceGroup({ icon: Icon, label, value, options, onChange }) {
  return (
    <fieldset className="rounded-3xl bg-white/85 p-4 shadow-sm">
      <legend className="sr-only">{label}</legend>
      <div className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-rose-500">
        <Icon className="size-4 shrink-0 text-pink-500" />
        <span>{label}</span>
      </div>
      <div className="grid gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={`rounded-2xl px-4 py-3 text-left text-sm font-black transition focus:outline-none focus:ring-4 focus:ring-pink-100 ${
              option === value
                ? "bg-rose-950 text-white shadow-lg shadow-rose-950/15"
                : "bg-pink-50 text-rose-800 hover:bg-pink-100 hover:text-rose-950"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl bg-pink-50 px-4 py-3">
      <span className="text-sm font-black uppercase tracking-[0.16em] text-rose-500">
        {label}
      </span>
      <span className="max-w-[65%] text-right font-black text-rose-950">{value}</span>
    </div>
  );
}

export default App;
