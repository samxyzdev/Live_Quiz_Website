import type { EditorQuestion } from "@repo/zod";

export type Question = EditorQuestion;
export type Diagram = Question["diagram"];

export interface Room {
  code: string;
  title: string;
  seconds: number;
  capacity: number;
  questions: Question[];
}

export interface Round {
  room: Room;
  name: string;
  answers: (number | null)[];
  // Keep the deadline across refreshes and visits to the standings.
  deadline?: number;
  selection?: number;
  preview?: boolean;
  host?: boolean;
}

export const starter: Question[] = [
  {
    text: "Which data structure follows First In, First Out?",
    choices: ["Stack", "Queue", "Tree", "Graph"],
    correct: 1,
    diagram: "queue",
  },
  {
    text: "Which operation adds an item to the top of a stack?",
    choices: ["Push", "Pop", "Peek", "Dequeue"],
    correct: 0,
    diagram: "stack",
  },
  {
    text: "What do we call a tree node with no children?",
    choices: ["Parent", "Branch", "Leaf", "Edge"],
    correct: 2,
    diagram: "tree",
  },
  {
    text: "What connects two vertices in a graph?",
    choices: ["Index", "Root", "Key", "Edge"],
    correct: 3,
    diagram: "network",
  },
  {
    text: "What is the first index in a JavaScript array?",
    choices: ["−1", "0", "1", "2"],
    correct: 1,
    diagram: "array",
  },
  {
    text: "Which search halves a sorted list at each step?",
    choices: [
      "Linear search",
      "Depth-first search",
      "Binary search",
      "Breadth-first search",
    ],
    correct: 2,
    diagram: "search",
  },
  {
    text: "What does the pop operation remove from a stack?",
    choices: [
      "The top item",
      "The oldest item",
      "The smallest item",
      "Every item",
    ],
    correct: 0,
    diagram: "stack",
  },
  {
    text: "How many children can a binary tree node have at most?",
    choices: ["One", "Two", "Three", "Four"],
    correct: 1,
    diagram: "tree",
  },
  {
    text: "Which operation removes the front item from a queue?",
    choices: ["Push", "Peek", "Enqueue", "Dequeue"],
    correct: 3,
    diagram: "queue",
  },
  {
    text: "Which structure is typically used for breadth-first search?",
    choices: ["Stack", "Set", "Queue", "Heap"],
    correct: 2,
    diagram: "network",
  },
];

export const exampleRoom: Room = {
  code: "8F3K",
  title: "DSA: Basic Concepts",
  seconds: 30,
  capacity: 50,
  questions: starter,
};

// The opening example is already in progress. Joining the same room starts at Q1.
export const exampleRound: Round = {
  room: {
    ...exampleRoom,
    questions: [...starter.slice(1, 5), starter[0], ...starter.slice(5, 8)],
  },
  name: "You",
  answers: [0, 2, 0, 1],
  preview: true,
  selection: 1,
};

export function freshRound(room: Room, name: string, host = false): Round {
  return { room, name, host, answers: [] };
}

export function addAnswer(
  round: Round,
  choice: number | null,
  now: number,
): Round {
  if (round.answers.length >= round.room.questions.length) return round;
  const expired = round.deadline !== undefined && now >= round.deadline;
  return {
    ...round,
    deadline: undefined,
    selection: undefined,
    preview: false,
    answers: [...round.answers, expired ? null : choice],
  };
}

const classmates = [
  "Aarav Sharma",
  "Diya Verma",
  "Rohan Mehta",
  "Ishita Sen",
  "Kunal Das",
  "Aanya Kapoor",
  "Arjun Gupta",
  "Meera Patel",
  "Kabir Shah",
  "Anaya Jain",
  "Dev Singh",
  "Nisha Rao",
  "Amir Khan",
  "Leela Roy",
  "Vivaan Joshi",
  "Maya Nair",
  "Arnav Reddy",
  "Aisha Ali",
  "Riya Mishra",
  "Aditya Bose",
  "Pooja Agarwal",
  "Veer Kumar",
  "Tara Sinha",
];

export function score(round: Round) {
  return round.answers.reduce<number>(
    (total, answer, index) =>
      total + Number(round.room.questions[index].correct === answer),
    0,
  );
}

// Simulated classmates use stable scores so that the same round always has the same ranks.
export function standings(round: Round) {
  const others = classmates
    .slice(0, round.room.capacity - 1)
    .map((name, index) => ({
      name,
      id: index + 1,
      points: Math.round(round.answers.length * (968 - 32 * index)),
    }));
  return [
    { name: round.name, id: 0, points: score(round) * 1000 },
    ...others,
  ].sort((a, b) => b.points - a.points || a.id - b.id);
}
