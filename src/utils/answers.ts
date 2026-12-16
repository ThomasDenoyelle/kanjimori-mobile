export function normalize(text: string): string {
    const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return normalized.toLowerCase().trim();
}

export function isCorrect(answer: string, correctAnswer: string): boolean {
    return normalize(answer) === normalize(correctAnswer);
}