export type QuizQuestion = {
  q: string;
  options: [string, string, string];
  correct: 0 | 1 | 2;
};

export type QuizLevel = {
  id: number;
  title: string;
  subtitle: string;
  questions: QuizQuestion[];
};

export type QuizState = {
  unlockedMax: number;
  lastLevel: number;
};

export const FISHER_QUESTION_BANK: QuizQuestion[] = [
  {
    q: 'Why does keeping quiet help on ice?',
    options: ['Fish can be cautious with noise', 'Ice becomes warmer', 'It makes the rod heavier'],
    correct: 0,
  },
  {
    q: 'Before walking onto a frozen lake, what should you confirm?',
    options: ['Ice thickness and clarity', 'Only the wind direction', 'Random guess'],
    correct: 0,
  },
  {
    q: 'Which type of ice tends to hold better?',
    options: ['Clear blue ice', 'Soft gray slush', 'Wet snow layer'],
    correct: 0,
  },
  {
    q: 'While waiting, which calm habit makes sense?',
    options: ['Quiet observation', 'Stomping to stay busy', 'Shouting to friends'],
    correct: 0,
  },
  {
    q: 'What often weakens ice in certain spots?',
    options: ['Moving water', 'Stars', 'Cold air'],
    correct: 0,
  },
  {
    q: 'In winter, why are fish usually less active?',
    options: ['Cold water slows activity', 'They forget how to swim', 'They become heavier instantly'],
    correct: 0,
  },
  {
    q: 'Under ice, what style of motion often works best?',
    options: ['Slow and steady motion', 'Very fast jerks', 'No movement forever'],
    correct: 0,
  },
  {
    q: 'Why is patience useful during ice fishing?',
    options: ['Fish can come slowly', 'Ice melts faster if you wait', 'The hole disappears'],
    correct: 0,
  },
  {
    q: 'If you hear sharp cracking nearby, what is the safest move?',
    options: ['Move away calmly', 'Run to the center', 'Ignore it completely'],
    correct: 0,
  },
  {
    q: 'What mindset fits ice fishing best?',
    options: ['Calm focus', 'Rush and speed', 'Anger at weather'],
    correct: 0,
  },

  {
    q: 'Why can ice covered with snow be more dangerous?',
    options: ['It can hide cracks and thin areas', 'It makes ice always thicker', 'It blocks the sun completely'],
    correct: 0,
  },
  {
    q: 'On unfamiliar ice, what is a smart first step?',
    options: ['Test near shore first', 'Walk fast to the middle', 'Jump to check strength'],
    correct: 0,
  },
  {
    q: 'Why is it better not to gather in one tight group?',
    options: ['Weight concentrates in one area', 'Fish can count people', 'It makes the ice blue'],
    correct: 0,
  },
  {
    q: 'What helps you stay steady and avoid slips?',
    options: ['Ice cleats / traction', 'Smooth soles', 'Wet socks'],
    correct: 0,
  },
  {
    q: 'What is a calm way to stay warm outdoors?',
    options: ['Wear extra layers', 'Remove gloves often', 'Sit on bare ice'],
    correct: 0,
  },
  {
    q: 'What process can reduce ice strength during warmer spells?',
    options: ['Thaw and refreeze cycles', 'Moonlight', 'Quiet weather'],
    correct: 0,
  },
  {
    q: 'Why keep a small clear space around the hole?',
    options: ['To avoid tripping and stay organized', 'To make ice melt', 'To scare fish away'],
    correct: 0,
  },
  {
    q: 'What can indicate it may be time to try another spot?',
    options: ['Long time with no bites', 'You finished tea', 'You like the view'],
    correct: 0,
  },
  {
    q: 'What can a sudden bright light near the hole cause?',
    options: ['Make fish more cautious', 'Make ice thicker instantly', 'Improve snow color'],
    correct: 0,
  },
  {
    q: 'When you are done, what should you do?',
    options: ['Pack safely and leave the area clean', 'Leave gear on ice', 'Break the ice more'],
    correct: 0,
  },

  {
    q: 'What does calm attention help you notice on the ice?',
    options: ['Small signals and subtle movement', 'Only loud sounds', 'Nothing at all'],
    correct: 0,
  },
  {
    q: 'Why do many people use gentle motions while fishing?',
    options: ['It looks natural to fish', 'It freezes water', 'It creates loud echoes'],
    correct: 0,
  },
  {
    q: 'What is a quiet approach that can improve results?',
    options: ['Stay still and consistent', 'Constantly move holes quickly', 'Kick snow into the water'],
    correct: 0,
  },
  {
    q: 'How can you handle cold hands in a calm way?',
    options: ['Dry warm mittens and breaks', 'Wash hands in snow', 'Remove gloves often'],
    correct: 0,
  },
  {
    q: 'Why revisit the same safe area sometimes?',
    options: ['You know the ice and conditions', 'Because fish always sleep', 'Because the lake is smaller'],
    correct: 0,
  },
  {
    q: 'In strong wind, what is a sensible response?',
    options: ['Stay close to known safe areas', 'Walk farther to open water', 'Throw snow into the air'],
    correct: 0,
  },
  {
    q: 'What helps bait look more natural underwater?',
    options: ['Small controlled motion', 'Dropping it loudly', 'Pulling it out fast'],
    correct: 0,
  },
  {
    q: 'Why is quiet attention often part of ice fishing lessons?',
    options: ['It trains calm patience', 'It makes ice colorful', 'It changes the time'],
    correct: 0,
  },
  {
    q: 'What is a safer way to travel across ice?',
    options: ['Slow steps, watching surface', 'Quick running', 'Jumping between cracks'],
    correct: 0,
  },
  {
    q: 'What should stay the top priority on ice?',
    options: ['Safety and calm', 'Loud music', 'Speed only'],
    correct: 0,
  },
];

export function buildLevels(): QuizLevel[] {
  const out: QuizLevel[] = [];

  const basics = FISHER_QUESTION_BANK.slice(0, 10);
  const safety = FISHER_QUESTION_BANK.slice(10, 20);
  const mastery = FISHER_QUESTION_BANK.slice(20, 30);

  for (let i = 1; i <= 30; i++) {
    const band = i <= 10 ? 1 : i <= 20 ? 2 : 3;
    const subtitle = band === 1 ? '(Basics)' : band === 2 ? '(Nature & Safety)' : '(Calm Mastery)';

    let questions: QuizQuestion[] = [];
    if (i >= 1 && i <= 3) questions = basics;
    else if (i >= 4 && i <= 6) questions = safety;
    else if (i >= 7 && i <= 9) questions = mastery;
    else {
      const bank = band === 1 ? basics : band === 2 ? safety : mastery;
      const start = ((i - 1) * 3) % bank.length;

      const picked: QuizQuestion[] = [];
      for (let k = 0; k < 10; k++) {
        picked.push(bank[(start + k) % bank.length]);
      }
      questions = picked;
    }

    out.push({
      id: i,
      title: `Level ${i}`,
      subtitle,
      questions,
    });
  }

  return out;
}

export const FISHER_QA_LIST: { q: string; answer: string }[] = FISHER_QUESTION_BANK.map((qq) => ({
  q: qq.q,
  answer: qq.options[qq.correct],
}));
