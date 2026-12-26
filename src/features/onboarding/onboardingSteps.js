export const SAVINGS_PERCENTS = [10, 20, 30];

// Thankan Chettan's lines, with the plain English question under them
export const STEP_TEXT = {
  name: {
    line: () => 'Namaskaram! Njan Thankan Chettan. Perentha?',
    question: "What's your name?",
    mood: 'mood_payday',
  },
  welcomeBack: {
    line: () => 'Veendum kandathil santhosham! Perentha?',
    question: 'What should I call you?',
    mood: 'mood_payday',
  },
  salary: {
    line: (name) => `Kollam, ${name}! Salary ethra aanu?`,
    question: 'How much do you get every month?',
    mood: 'mood_payday',
  },
  savings: {
    line: () => 'Kidu! Athil ethra save cheyyanam?',
    question: 'How much to save by month end?',
    mood: 'mood_saved',
  },
};
