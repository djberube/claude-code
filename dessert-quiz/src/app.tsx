import { createSignal, For, Show } from "solid-js";

export interface Question {
  id: number;
  question: string;
  options: Array<{
    text: string;
    value: string;
  }>;
}

export interface DessertResult {
  name: string;
  description: string;
  emoji: string;
  gradient: string;
}

export const questions: Question[] = [
  {
    id: 1,
    question: "What's your ideal weekend activity?",
    options: [
      { text: "Reading a book", value: "A" },
      { text: "Going out with friends", value: "B" },
      { text: "Trying a new hobby", value: "C" },
      { text: "Relaxing at home", value: "D" },
    ],
  },
  {
    id: 2,
    question: "Pick a color:",
    options: [
      { text: "Pastel pink", value: "A" },
      { text: "Rich brown", value: "B" },
      { text: "Vibrant red", value: "C" },
      { text: "Soft cream", value: "D" },
    ],
  },
  {
    id: 3,
    question: "How do you handle stress?",
    options: [
      { text: "Take deep breaths and meditate", value: "A" },
      { text: "Eat comfort food", value: "B" },
      { text: "Scream into a pillow", value: "C" },
      { text: "Dissociate entirely", value: "D" },
    ],
  },
  {
    id: 4,
    question: "If you could have any superpower:",
    options: [
      { text: "Flying", value: "A" },
      { text: "Invisibility", value: "B" },
      { text: "Ability to communicate with squirrels", value: "C" },
      { text: "Teleportation but only to IKEA locations", value: "D" },
    ],
  },
  {
    id: 5,
    question: "What's your take on pigeons?",
    options: [
      { text: "They're fine, I guess", value: "A" },
      { text: "Underrated birds", value: "B" },
      { text: "Government drones", value: "C" },
      { text: "My sworn enemies in an ancient war I cannot discuss", value: "D" },
    ],
  },
  {
    id: 6,
    question: "The moon is:",
    options: [
      { text: "A natural satellite", value: "A" },
      { text: "Beautiful", value: "B" },
      { text: "Concerning", value: "C" },
      { text: "Watching. Always watching.", value: "D" },
    ],
  },
  {
    id: 7,
    question: "If you found a mysterious button that says 'DO NOT PRESS':",
    options: [
      { text: "Don't press it", value: "A" },
      { text: "Ask someone what it does first", value: "B" },
      { text: "Press it immediately", value: "C" },
      { text: "Press it 37 times while chanting in a forgotten language", value: "D" },
    ],
  },
  {
    id: 8,
    question: "How many teeth do you think a strawberry has?",
    options: [
      { text: "Strawberries don't have teeth...?", value: "A" },
      { text: "What kind of question is this?", value: "B" },
      { text: "At least 12", value: "C" },
      { text: "THEY TOLD ME NOT TO COUNT THEM", value: "D" },
    ],
  },
  {
    id: 9,
    question: "Complete this sentence: 'The cryptids are gathering because...'",
    options: [
      { text: "I don't want to complete this sentence", value: "A" },
      { text: "...this is getting weird", value: "B" },
      { text: "...the prophecy demands it", value: "C" },
      { text: "...I INVITED THEM. IT'S MY BIRTHDAY PARTY. 🎉", value: "D" },
    ],
  },
  {
    id: 10,
    question: "Final question: What is your relationship with the concept of time?",
    options: [
      { text: "Time is linear and measurable", value: "A" },
      { text: "Time is what clocks tell us", value: "B" },
      { text: "Time is a flat circle", value: "C" },
      { text: "Time is a soup and I'm drowning in it but also I AM the soup", value: "D" },
    ],
  },
];

export const dessertResults: Record<string, DessertResult> = {
  "vanilla-ice-cream": {
    name: "Vanilla Ice Cream",
    emoji: "🍦",
    description:
      "You're a classic! Reliable, sweet, and universally loved. You might seem simple at first, but you're the foundation that makes everything better.",
    gradient: "from-cream-100 to-cream-200",
  },
  "chocolate-cake": {
    name: "Chocolate Cake",
    emoji: "🍰",
    description:
      "Rich, indulgent, and deeply satisfying. You're the life of the party and people can't get enough of you. You know what you like and you're not afraid to go all in.",
    gradient: "from-dessert-chocolate to-amber-800",
  },
  "strawberry-shortcake": {
    name: "Strawberry Shortcake",
    emoji: "🍓",
    description:
      "Sweet with a hint of tang! You're vibrant, fresh, and bring brightness to every situation. You're complex - multiple layers that all come together perfectly.",
    gradient: "from-dessert-pink to-dessert-berry",
  },
  "tiramisu": {
    name: "Tiramisu",
    emoji: "🍮",
    description:
      "Sophisticated and mysterious, with a hint of coffee-fueled chaos. You're cultured, complex, and honestly? A little bit unhinged in the best way.",
    gradient: "from-amber-100 to-dessert-chocolate",
  },
  "cosmic-brownie": {
    name: "Cosmic Brownie",
    emoji: "🌌",
    description:
      "You contain multitudes (and rainbow chips). You understand that reality is stranger than fiction. Time is a construct. The brownies are watching.",
    gradient: "from-purple-900 via-violet-600 to-pink-500",
  },
  "eldritch-pudding": {
    name: "Eldritch Pudding",
    emoji: "👁️",
    description:
      "You've transcended the concept of 'dessert' and possibly 'reality'. You're the friend who sends cryptic messages at 3am that somehow make perfect sense. The void says hello.",
    gradient: "from-black via-emerald-900 to-purple-900",
  },
};

export function calculateResult(answers: string[]): DessertResult {
  const counts = { A: 0, B: 0, C: 0, D: 0 };
  answers.forEach((answer) => {
    counts[answer as keyof typeof counts]++;
  });

  const maxCount = Math.max(...Object.values(counts));
  const dominantAnswer = Object.entries(counts).find(
    ([_, count]) => count === maxCount
  )?.[0];

  const resultMap: Record<string, string> = {
    A: "vanilla-ice-cream",
    B: "chocolate-cake",
    C: "strawberry-shortcake",
    D: "eldritch-pudding",
  };

  // Special cases for mixed results
  if (counts.C >= 3 && counts.D >= 3) {
    return dessertResults["cosmic-brownie"];
  }
  if (counts.B >= 4 && counts.C >= 2) {
    return dessertResults["tiramisu"];
  }

  return dessertResults[resultMap[dominantAnswer || "A"]];
}

export default function App() {
  const [currentQuestion, setCurrentQuestion] = createSignal(0);
  const [answers, setAnswers] = createSignal<string[]>([]);
  const [result, setResult] = createSignal<DessertResult | null>(null);

  const selectAnswer = (value: string) => {
    const newAnswers = [...answers(), value];
    setAnswers(newAnswers);

    if (currentQuestion() < questions.length - 1) {
      setTimeout(() => {
        setCurrentQuestion(currentQuestion() + 1);
      }, 200);
    } else {
      setTimeout(() => {
        setResult(calculateResult(newAnswers));
      }, 300);
    }
  };

  const restart = () => {
    setCurrentQuestion(0);
    setAnswers([]);
    setResult(null);
  };

  return (
    <div class="min-h-screen bg-gradient-to-br from-dessert-pink/20 via-dessert-cream to-dessert-mint/20 flex items-center justify-center p-4">
      <div class="max-w-2xl w-full">
        <Show when={!result()}>
          <div class="text-center mb-8">
            <h1 class="font-display text-6xl mb-4 text-dessert-chocolate">
              What Dessert Am I?
            </h1>
            <p class="text-gray-600">
              Question {currentQuestion() + 1} of {questions.length}
            </p>
            <div class="w-full bg-gray-200 rounded-full h-2 mt-4">
              <div
                class="bg-gradient-to-r from-dessert-pink to-dessert-berry h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${((currentQuestion() + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div class="bg-white rounded-2xl shadow-2xl p-8 transform transition-all duration-300">
            <h2 class="text-2xl font-bold mb-6 text-gray-800">
              {questions[currentQuestion()].question}
            </h2>
            <div class="space-y-3">
              <For each={questions[currentQuestion()].options}>
                {(option) => (
                  <button
                    onClick={() => selectAnswer(option.value)}
                    class="w-full p-4 text-left rounded-xl border-2 border-gray-200 hover:border-dessert-pink hover:bg-dessert-pink/10 transition-all duration-200 transform hover:scale-102 active:scale-98 font-medium"
                  >
                    {option.text}
                  </button>
                )}
              </For>
            </div>
          </div>
        </Show>

        <Show when={result()}>
          <div class="text-center">
            <h1 class="font-display text-6xl mb-8 text-dessert-chocolate">
              You are...
            </h1>
            <div
              class={`bg-gradient-to-br ${result()!.gradient} rounded-2xl shadow-2xl p-12 text-white`}
            >
              <div class="text-8xl mb-4">{result()!.emoji}</div>
              <h2 class="text-4xl font-bold mb-4">{result()!.name}</h2>
              <p class="text-xl leading-relaxed mb-8 text-white/90">
                {result()!.description}
              </p>
              <button
                onClick={restart}
                class="bg-white text-gray-800 px-8 py-3 rounded-full font-bold hover:scale-105 transform transition-all duration-200 shadow-lg"
              >
                Take Quiz Again
              </button>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}
