// Builds a downloadable PDF report of a completed quiz attempt using the vendored
// jsPDF UMD build (window.jspdf), loaded as a plain <script> in index.html.
export function downloadResultsPdf(topic, session) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const marginX = 48;
  const marginBottom = 48;
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = doc.internal.pageSize.getWidth() - marginX * 2;
  let y = 56;

  const { correct, total } = session.score();
  const percent = total ? Math.round((correct / total) * 100) : 0;

  const writeLine = (text, { bold = false, size = 10.5, gapBefore = 0 } = {}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const wrapped = doc.splitTextToSize(text, maxWidth);
    const height = wrapped.length * (size + 3.5) + gapBefore;
    if (y + height > pageHeight - marginBottom) {
      doc.addPage();
      y = 56;
    }
    y += gapBefore;
    doc.text(wrapped, marginX, y);
    y += wrapped.length * (size + 3.5);
  };

  writeLine(`Quiz Results — ${topic}`, { bold: true, size: 18 });
  writeLine(`Date: ${new Date().toLocaleString()}`, { size: 11, gapBefore: 4 });
  writeLine(`Score: ${correct} / ${total} (${percent}%)`, { size: 11 });

  session.answers.forEach((answer, index) => {
    if (!answer) return;
    writeLine(`${index + 1}. ${answer.question}`, { bold: true, size: 12, gapBefore: 16 });
    const yourAnswerText = answer.options[answer.selected] || "(no answer)";
    writeLine(
      `Your answer: ${yourAnswerText} ${answer.isCorrect ? "(Correct)" : "(Incorrect)"}`
    );
    if (!answer.isCorrect) {
      writeLine(`Correct answer: ${answer.options[answer.correct]}`);
    }
    if (answer.explanation) {
      writeLine(`Explanation: ${answer.explanation}`);
    }
  });

  const safeTopic = topic.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  doc.save(`${safeTopic}-quiz-results.pdf`);
}
