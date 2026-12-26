export const STEPS = ['name', 'salary', 'savings'];
export const SAVINGS_PERCENTS = [10, 20, 30];

// Thankan Chettan's lines, each with the plain English question under it
export const CHAT_TEXT = {
  name: {
    line: () => 'Namaskaram! Njan Thankan Chettan. Perentha?',
    question: "What's your name?",
    label: 'Your name',
    note: 'Saved only on this phone. No account needed.',
  },
  salary: {
    line: (name) => `Kollam, ${name}! Salary ethra aanu?`,
    question: 'How much do you get every month?',
    label: 'Monthly salary',
    note: 'You can change this anytime',
  },
};
