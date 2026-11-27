import type { Answer, Question } from "@/lib/schemas";

export type Step = "describe" | "questions" | "spec" | "plan" | "build";

export const STEPS: { id: Step; label: string }[] = [
  { id: "describe", label: "Describe" },
  { id: "questions", label: "Questions" },
  { id: "spec", label: "Spec" },
  { id: "plan", label: "Plan" },
  { id: "build", label: "Build" },
];

export const OTHER = "__other__";

export type WizardState = {
  step: Step;
  idea: string;
  questions: Question[];
  questionsIdea: string;
  questionIndex: number;
  choices: Record<string, string>;
  others: Record<string, string>;
  spec: string;
  specIdea: string;
  plan: string;
  tasks: string;
  buildId: string | null;
  buildStartedAt: number | null;
  buildConfirmed: boolean;
  buildError: string | null;
};

export const initialState: WizardState = {
  step: "describe",
  idea: "",
  questions: [],
  questionsIdea: "",
  questionIndex: 0,
  choices: {},
  others: {},
  spec: "",
  specIdea: "",
  plan: "",
  tasks: "",
  buildId: null,
  buildStartedAt: null,
  buildConfirmed: false,
  buildError: null,
};

export type WizardAction =
  | { type: "restore"; state: WizardState }
  | { type: "setIdea"; idea: string }
  | { type: "questionsReady"; questions: Question[]; idea: string }
  | { type: "choose"; id: string; value: string }
  | { type: "other"; id: string; text: string }
  | { type: "showQuestion"; index: number }
  | { type: "goto"; step: Step }
  | { type: "writeSpec" }
  | { type: "specDone"; spec: string }
  | { type: "planDone"; plan: string; tasks: string }
  | { type: "buildRequested"; buildId: string }
  | { type: "buildConfirmed" }
  | { type: "buildRejected"; error: string }
  | { type: "reset" };

export function currentQuestions(state: WizardState) {
  return state.questionsIdea === state.idea ? state.questions : [];
}

export function currentSpec(state: WizardState) {
  return state.specIdea === state.idea ? state.spec : "";
}

function recommended(questions: Question[]) {
  return Object.fromEntries(questions.map((q) => [q.id, q.recommended]));
}

export function wizardReducer(
  state: WizardState,
  action: WizardAction,
): WizardState {
  switch (action.type) {
    case "restore":
      return action.state;
    case "setIdea":
      return { ...state, idea: action.idea };
    case "questionsReady":
      if (state.step !== "describe") return state;
      return {
        ...initialState,
        idea: state.idea,
        step: "questions",
        questions: action.questions,
        questionsIdea: action.idea,
        choices: recommended(action.questions),
      };
    case "choose":
      return {
        ...state,
        choices: { ...state.choices, [action.id]: action.value },
      };
    case "other":
      return {
        ...state,
        others: { ...state.others, [action.id]: action.text },
      };
    case "showQuestion":
      return {
        ...state,
        questionIndex: Math.max(
          0,
          Math.min(action.index, state.questions.length - 1),
        ),
      };
    case "goto":
      return { ...state, step: action.step };
    case "writeSpec":
      return {
        ...state,
        step: "spec",
        spec: "",
        plan: "",
        tasks: "",
        buildId: null,
        buildConfirmed: false,
        buildError: null,
      };
    case "specDone":
      return { ...state, spec: action.spec, specIdea: state.idea };
    case "planDone":
      return { ...state, plan: action.plan, tasks: action.tasks };
    case "buildRequested":
      return {
        ...state,
        step: "build",
        buildId: action.buildId,
        buildStartedAt: Date.now(),
        buildConfirmed: false,
        buildError: null,
      };
    case "buildConfirmed":
      return { ...state, buildConfirmed: true };
    case "buildRejected":
      return {
        ...state,
        step: "plan",
        buildId: null,
        buildStartedAt: null,
        buildConfirmed: false,
        buildError: action.error,
      };
    case "reset":
      return initialState;
  }
}

export function answersFrom(state: WizardState): Answer[] {
  return state.questions.map((q) => {
    const choice = state.choices[q.id];
    const answer =
      choice === OTHER
        ? state.others[q.id]?.trim() || "No preference"
        : (q.options.find((o) => o.value === choice)?.label ?? "No preference");
    return { question: q.question, answer };
  });
}

export function reachable(state: WizardState, step: Step) {
  switch (step) {
    case "describe":
      return true;
    case "questions":
      return state.questions.length > 0;
    case "spec":
      return Boolean(state.spec);
    case "plan":
      return Boolean(state.tasks);
    case "build":
      return Boolean(state.buildId);
  }
}
