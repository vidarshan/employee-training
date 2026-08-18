import { loadQuestionBank } from "./data.js";
import { QuizSession } from "./quiz.js";
import { saveProgress, loadProgress, clearProgress, hasProgress } from "./progress.js";
import { downloadResultsPdf } from "./pdf.js";

const app = document.getElementById("app");

const state = {
  view: "loading", // loading | menu | quiz | results | error
  bank: {},
  topic: null,
  session: null,
  error: null,
  revealed: null, // the option letter just answered, shown with feedback before advancing
};

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function topBar({ title, showBack = false }) {
  return `
    <div class="top-bar">
      ${showBack ? '<button type="button" class="top-bar__back" data-action="back-to-menu" aria-label="Back to topics">&larr;</button>' : ""}
      <span class="top-bar__title">${escapeHtml(title)}</span>
    </div>
  `;
}

function render() {
  switch (state.view) {
    case "loading":
      return renderLoading();
    case "error":
      return renderError();
    case "menu":
      return renderMenu();
    case "quiz":
      return renderQuiz();
    case "results":
      return renderResults();
    default:
      return "";
  }
}

function renderLoading() {
  app.innerHTML = `<p class="status">Loading quiz content…</p>`;
}

function renderError() {
  app.innerHTML = `
    <div class="status status--error">
      <p>${escapeHtml(state.error || "Something went wrong loading the quiz.")}</p>
      <button type="button" data-action="retry">Try again</button>
    </div>
  `;
}

function renderMenu() {
  const topics = Object.keys(state.bank);

  if (topics.length === 0) {
    app.innerHTML = topBar({ title: "Quizzes" }) + `<div class="status">No quiz topics are available right now. Please check back later.</div>`;
    return;
  }

  const cards = topics
    .map((topic) => {
      const count = state.bank[topic].length;
      const resumable = hasProgress(topic);
      return `
        <button type="button" class="topic-card" data-action="select-topic" data-topic="${escapeHtml(topic)}">
          <span class="topic-card__body">
            <span class="topic-card__title">${escapeHtml(topic)}</span>
            <span class="topic-card__meta">${count} question${count === 1 ? "" : "s"}</span>
          </span>
          ${resumable ? '<span class="topic-card__badge">Resume</span>' : ""}
        </button>
      `;
    })
    .join("");

  app.innerHTML = `
    ${topBar({ title: "Quizzes" })}
    <div class="view">
      <div class="topic-list">${cards}</div>
    </div>
  `;
}

function renderQuiz() {
  const session = state.session;
  const question = session.currentQuestion();
  const revealed = state.revealed;
  const answer = revealed ? session.answers[session.currentIndex] : null;

  const optionsHtml = ["A", "B", "C", "D"]
    .map((key) => {
      const label = question.options[key];
      let extraClass = "";
      let icon = "";
      if (revealed) {
        if (key === question.correct) {
          extraClass = "option--correct";
          icon = '<span class="option__icon">✓</span>';
        } else if (key === revealed) {
          extraClass = "option--incorrect";
          icon = '<span class="option__icon">✕</span>';
        } else {
          extraClass = "option--other";
        }
      }
      return `
        <button type="button" class="option ${extraClass}" data-action="answer" data-option="${key}" ${revealed ? "disabled" : ""}>
          <span class="option__label">${escapeHtml(label)}</span>
          ${icon}
        </button>
      `;
    })
    .join("");

  const isLastQuestion = session.currentIndex === session.total - 1;

  app.innerHTML = `
    ${topBar({ title: state.topic, showBack: true })}
    <div class="view">
      <p class="quiz-progress">Question ${session.currentIndex + 1} of ${session.total}</p>
      <p class="quiz-question">${escapeHtml(question.question)}</p>
      <div class="options">${optionsHtml}</div>
      ${
        revealed && answer.explanation
          ? `<div class="explanation-card">${escapeHtml(answer.explanation)}</div>`
          : ""
      }
      ${
        revealed
          ? `
        <button type="button" class="btn btn--filled btn--full next-button" data-action="next-question">
          ${isLastQuestion ? "See Results" : "Next Question"}
        </button>
      `
          : ""
      }
    </div>
  `;
}

function renderResults() {
  const session = state.session;
  const { correct, total } = session.score();

  const rows = session.answers
    .map((answer, index) => {
      if (!answer) return "";
      const yourAnswer = answer.options[answer.selected] || "(no answer)";
      const correctAnswer = answer.options[answer.correct];
      return `
        <li class="result-row ${answer.isCorrect ? "result-row--correct" : "result-row--incorrect"}">
          <p class="result-row__question">${index + 1}. ${escapeHtml(answer.question)}</p>
          <p class="result-row__answer">Your answer: ${escapeHtml(yourAnswer)}</p>
          ${!answer.isCorrect ? `<p class="result-row__answer">Correct answer: ${escapeHtml(correctAnswer)}</p>` : ""}
          ${answer.explanation ? `<p class="result-row__explanation">${escapeHtml(answer.explanation)}</p>` : ""}
        </li>
      `;
    })
    .join("");

  app.innerHTML = `
    ${topBar({ title: "Results", showBack: true })}
    <div class="view">
      <div class="results-summary">
        <p class="results-summary__score">${correct} / ${total}</p>
        <p class="results-summary__caption">Quiz complete</p>
      </div>
      <div class="results-actions">
        <button type="button" class="btn btn--filled btn--full" data-action="download-pdf">Download PDF</button>
        <button type="button" class="btn btn--light btn--full" data-action="retake">Retake Quiz</button>
        <button type="button" class="btn btn--subtle" data-action="back-to-menu">Back to Topics</button>
      </div>
      <ol class="results-list">${rows}</ol>
    </div>
  `;
}

async function init() {
  state.view = "loading";
  render();
  try {
    state.bank = await loadQuestionBank();
    state.view = "menu";
  } catch (err) {
    state.error = err.message || String(err);
    state.view = "error";
  }
  render();
}

function startTopic(topic) {
  const questions = state.bank[topic];
  const saved = loadProgress(topic);
  state.topic = topic;
  state.session = new QuizSession(topic, questions, saved);
  state.revealed = null;
  state.view = state.session.isComplete ? "results" : "quiz";
  render();
}

function handleSelectOption(option) {
  if (state.revealed) return; // already answered this question, ignore extra clicks
  state.session.recordAnswer(option);
  state.revealed = option;
  render();
}

function handleNext() {
  const session = state.session;
  session.advance();
  state.revealed = null;

  if (session.isComplete) {
    clearProgress(session.topic);
    state.view = "results";
  } else {
    saveProgress(session.topic, session.toState());
  }
  render();
}

app.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "retry") {
    init();
  } else if (action === "select-topic") {
    startTopic(target.dataset.topic);
  } else if (action === "answer") {
    handleSelectOption(target.dataset.option);
  } else if (action === "next-question") {
    handleNext();
  } else if (action === "back-to-menu") {
    state.view = "menu";
    render();
  } else if (action === "retake") {
    clearProgress(state.topic);
    startTopic(state.topic);
  } else if (action === "download-pdf") {
    downloadResultsPdf(state.topic, state.session);
  }
});

init();
