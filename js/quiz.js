// In-memory state machine for a single quiz attempt: question order, answers given,
// and scoring. Can be rehydrated from a saved localStorage state to resume an attempt.
function shuffle(array) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class QuizSession {
  constructor(topic, questions, savedState = null) {
    this.topic = topic;
    this.questions = questions;

    const canResume =
      savedState &&
      Array.isArray(savedState.order) &&
      savedState.order.length === questions.length;

    if (canResume) {
      this.order = savedState.order;
      this.answers = savedState.answers || [];
      this.currentIndex = savedState.currentIndex || 0;
      this.startedAt = savedState.startedAt || Date.now();
    } else {
      this.order = shuffle(questions.map((_, i) => i));
      this.answers = [];
      this.currentIndex = 0;
      this.startedAt = Date.now();
    }
  }

  get total() {
    return this.order.length;
  }

  get isComplete() {
    return this.currentIndex >= this.total;
  }

  currentQuestion() {
    if (this.isComplete) return null;
    return this.questions[this.order[this.currentIndex]];
  }

  // Records the answer for the current question without advancing, so the UI
  // can reveal correct/incorrect feedback before moving on.
  recordAnswer(selectedOption) {
    const q = this.currentQuestion();
    if (!q) return;
    this.answers[this.currentIndex] = {
      question: q.question,
      options: q.options,
      selected: selectedOption,
      correct: q.correct,
      isCorrect: selectedOption === q.correct,
      explanation: q.explanation,
    };
  }

  advance() {
    this.currentIndex += 1;
  }

  score() {
    const correct = this.answers.filter((a) => a && a.isCorrect).length;
    return { correct, total: this.total };
  }

  toState() {
    return {
      order: this.order,
      answers: this.answers,
      currentIndex: this.currentIndex,
      startedAt: this.startedAt,
    };
  }
}
